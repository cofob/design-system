//! A simulated server. Replace the requests of the store with calls to your API.

mod logs;
mod pipeline;
mod random;
mod seed;
mod services;

use std::{collections::BTreeMap, time::Duration};

use gpui::{Context, SharedString};
use jiff::Timestamp;

pub use self::seed::CURRENT_MEMBER;
use self::{
    pipeline::create_steps,
    seed::{Database, missing_database},
    services::{DAY, HOUR, health_path, periods},
};
use crate::types::{
    Access, Backup, BackupKind, Deployment, DeploymentStatus, Hour, Id, Incident, IncidentStatus,
    Invitation, LogEntry, MEMORY_LIMIT, Member, NewService, Notification, NotificationKind,
    Restore, Role, Service, ServiceSettings, ServiceStatus, UptimeDay, Variable,
};

/// The messages for the fields of a form, by the name of the field.
pub type FieldErrors = BTreeMap<&'static str, SharedString>;

/// Error of a request.
#[derive(Clone, Debug, Default)]
pub struct ApiError {
    pub message: SharedString,
    pub fields: FieldErrors,
}

impl ApiError {
    pub fn new(message: impl Into<SharedString>) -> Self {
        Self {
            message: message.into(),
            fields: FieldErrors::new(),
        }
    }

    /// Returns an error if a field has one.
    fn check(message: &'static str, fields: FieldErrors) -> Result<()> {
        if fields.is_empty() {
            return Ok(());
        }
        Err(Self {
            message: message.into(),
            fields,
        })
    }
}

pub type Result<T> = std::result::Result<T, ApiError>;

/// The time for each line of the output of a deployment.
const LINE_DELAY: Duration = Duration::from_millis(260);
const RESTORE_DELAY: Duration = Duration::from_millis(350);

/// The time of the system, or a fixed time for tests.
#[derive(Clone, Copy, Default)]
pub struct Clock(pub Option<Timestamp>);

impl Clock {
    pub fn now(self) -> Timestamp {
        self.0.unwrap_or_else(Timestamp::now)
    }
}

pub struct Server {
    pub db: Database,
    clock: Clock,
    next_id: usize,
}

impl Server {
    pub fn new(clock: Clock) -> Self {
        Self {
            db: Database::new(clock.now()),
            clock,
            next_id: 1,
        }
    }

    fn create_id(&mut self, prefix: &str) -> Id {
        self.next_id += 1;
        format!("{prefix}-new-{}", self.next_id).into()
    }

    fn service(&self, id: &str) -> Result<&Service> {
        let service = self.db.services.iter().find(|service| service.id == id);
        service.ok_or_else(|| ApiError::new(format!("{id} does not exist.")))
    }

    fn change_service(&mut self, id: &str, change: impl FnOnce(&mut Service)) {
        if let Some(service) = self.db.services.iter_mut().find(|service| service.id == id) {
            change(service);
        }
    }

    fn notify(&mut self, kind: NotificationKind, title: String, path: String) {
        let id = self.create_id("notification");
        self.db.notifications.push(Notification {
            id,
            kind,
            title: title.into(),
            path: path.into(),
            created_at: self.clock.now(),
            read: false,
        });
    }

    /* Services */

    pub fn create_service(&mut self, input: &NewService) -> Result<Service> {
        let mut errors = FieldErrors::new();
        let allowed =
            |char: char| char.is_ascii_lowercase() || char.is_ascii_digit() || char == '-';
        let valid = (2..=30).contains(&input.id.len())
            && input.id.starts_with(|char: char| char.is_ascii_lowercase())
            && input.id.chars().all(allowed);
        if !valid {
            let text = "Use 2 to 30 lowercase letters, digits, and hyphens. Start with a letter.";
            errors.insert("id", text.into());
        } else if self.service(&input.id).is_ok() {
            errors.insert("id", format!("{} exists already.", input.id).into());
        }
        let parts: Vec<&str> = input.repository.split('/').collect();
        let word = |char: char| char.is_ascii_alphanumeric() || "_.-".contains(char);
        let valid = |part: &&str| !part.is_empty() && part.chars().all(word);
        if parts.len() < 2 || !parts.iter().all(valid) {
            let text = "Enter a repository such as git.example.com/platform/shop.";
            errors.insert("repository", text.into());
        }
        ApiError::check("The service has errors.", errors)?;

        let now = self.clock.now();
        let service = Service {
            id: input.id.clone(),
            kind: input.kind,
            region: input.region,
            status: ServiceStatus::Stopped,
            repository: input.repository.clone(),
            settings: ServiceSettings {
                branch: "main".into(),
                description: "".into(),
                auto_deploy: true,
                instances: 1,
                memory: 256,
                health_path: health_path(input.kind).into(),
            },
            version: 0,
            deployed_at: now,
            latency: 0,
            hours: periods(now, HOUR, 168)
                .map(|time| Hour {
                    time,
                    requests: 0,
                    errors: 0,
                })
                .collect(),
            uptime: periods(now, DAY, 90)
                .map(|time| UptimeDay {
                    time,
                    downtime_minutes: 0,
                })
                .collect(),
        };
        let database = Variable {
            id: format!("{}-DATABASE_URL", service.id).into(),
            key: "DATABASE_URL".into(),
            value: "postgres://db.internal/new".into(),
            secret: true,
        };
        self.db.variables.insert(service.id.clone(), vec![database]);
        self.db.services.push(service.clone());
        Ok(service)
    }

    pub fn set_service_status(&mut self, ids: &[Id], status: ServiceStatus) -> Result<()> {
        for id in ids {
            self.service(id)?;
            self.change_service(id, |service| service.status = status);
        }
        Ok(())
    }

    pub fn update_service(&mut self, id: &str, settings: ServiceSettings) -> Result<Service> {
        let mut errors = FieldErrors::new();
        let size = |settings: &ServiceSettings| settings.instances * settings.memory;
        let others = self.db.services.iter().filter(|service| service.id != id);
        let used: u32 = others.map(|service| size(&service.settings)).sum();
        let word = |char: char| char.is_ascii_alphanumeric() || "_./-".contains(char);
        if settings.branch.is_empty() || !settings.branch.chars().all(word) {
            errors.insert("branch", "Enter a branch without spaces.".into());
        }
        if !settings.health_path.is_empty() && !settings.health_path.starts_with('/') {
            errors.insert("health_path", "Start the path with a slash.".into());
        }
        if used + size(&settings) > MEMORY_LIMIT {
            let free = MEMORY_LIMIT.saturating_sub(used) / settings.memory;
            let text = format!("Only {free} instances of this size fit in the memory quota.");
            errors.insert("instances", text.into());
        }
        ApiError::check("The settings have errors.", errors)?;
        self.change_service(id, |service| service.settings = settings);
        self.service(id).cloned()
    }

    pub fn delete_services(&mut self, ids: &[Id]) {
        self.db
            .services
            .retain(|service| !ids.contains(&service.id));
    }

    pub fn delete_service_with_backups(&mut self, id: &str) {
        self.db.services.retain(|service| service.id != id);
        self.db.backups.retain(|backup| backup.service_id != id);
    }

    /// Returns the lines after `after`, or the last 120 lines.
    pub fn log(&self, service: &str, after: Option<u64>) -> Result<Vec<LogEntry>> {
        Ok(logs::read_log(
            self.service(service)?,
            after,
            self.clock.now(),
        ))
    }

    pub fn variables(&self, service: &str) -> Vec<Variable> {
        self.db.variables.get(service).cloned().unwrap_or_default()
    }

    pub fn set_variables(&mut self, service: Id, variables: Vec<Variable>) -> Vec<Variable> {
        self.db.variables.insert(service, variables.clone());
        variables
    }

    /* Deployments */

    pub fn deployment(&self, id: &str) -> Result<Deployment> {
        let deployment = self
            .db
            .deployments
            .iter()
            .find(|deployment| deployment.id == id);
        deployment
            .cloned()
            .ok_or_else(|| ApiError::new(format!("{id} does not exist.")))
    }

    pub fn start_deployment(
        &mut self,
        service_id: &Id,
        rollback_to: Option<u32>,
        cx: &mut Context<Self>,
    ) -> Result<Deployment> {
        let service = self.service(service_id)?.clone();
        let deployments = self.db.deployments.iter();
        let history: Vec<&Deployment> = deployments
            .filter(|deployment| deployment.service_id == *service_id)
            .collect();
        if history
            .iter()
            .any(|deployment| deployment.status == DeploymentStatus::Running)
        {
            return Err(ApiError::new(format!(
                "Another deployment of {service_id} runs."
            )));
        }
        let versions = history.iter().map(|deployment| deployment.version);
        let version = versions.chain([service.version]).max().unwrap_or_default() + 1;
        let source = history
            .iter()
            .find(|deployment| Some(deployment.version) == rollback_to);
        let commit = match source {
            Some(source) => source.commit.clone(),
            None => format!("{:x}", 0x4f3_a21c + version * 7919).into(),
        };
        let mut plan = create_steps(&service, version, rollback_to.is_some());
        let variables = self.variables(service_id);
        let has_database = variables
            .iter()
            .any(|variable| variable.key == "DATABASE_URL" && !variable.value.is_empty());
        if let Some(check) = plan.last_mut().filter(|_| !has_database) {
            check.output = missing_database();
        }
        let mut steps = plan.clone();
        steps.iter_mut().for_each(|step| step.output.clear());
        let deployment = Deployment {
            id: format!("{service_id}-{version}").into(),
            service_id: service_id.clone(),
            version,
            rollback_to,
            commit,
            message: match rollback_to {
                Some(version) => format!("Go back to version {version}").into(),
                None => "Deploy the last commit".into(),
            },
            member_id: CURRENT_MEMBER.into(),
            status: DeploymentStatus::Running,
            started_at: self.clock.now(),
            finished_at: None,
            steps,
            step: 0,
        };
        self.db.deployments.push(deployment.clone());

        // Runs the steps like a build machine. The app only asks for the state.
        let id = deployment.id.clone();
        cx.spawn(async move |this, cx| {
            loop {
                cx.background_executor().timer(LINE_DELAY).await;
                let runs = this.update(cx, |this, _| this.advance(&id, &plan, has_database));
                if !runs.unwrap_or(false) {
                    return;
                }
            }
        })
        .detach();
        Ok(deployment)
    }

    /// Writes the next line, starts the next step, or ends the deployment. Returns whether it still runs.
    fn advance(&mut self, id: &str, plan: &[crate::types::DeploymentStep], succeeds: bool) -> bool {
        let mut deployments = self.db.deployments.iter_mut();
        let Some(deployment) = deployments
            .find(|deployment| deployment.id == id)
            .filter(|deployment| deployment.status == DeploymentStatus::Running)
        else {
            return false;
        };
        let output = &mut deployment.steps[deployment.step].output;
        if let Some(line) = plan[deployment.step].output.get(output.len()) {
            output.push(line.clone());
            return true;
        }
        if deployment.step + 1 < plan.len() {
            deployment.step += 1;
            return true;
        }
        let now = self.clock.now();
        deployment.finished_at = Some(now);
        deployment.status = if succeeds {
            DeploymentStatus::Succeeded
        } else {
            DeploymentStatus::Failed
        };
        let (service_id, version) = (deployment.service_id.clone(), deployment.version);
        if succeeds {
            self.change_service(&service_id, |service| {
                service.status = ServiceStatus::Running;
                service.version = version;
                service.deployed_at = now;
            });
            for incident in &mut self.db.incidents {
                if incident.service_id == service_id && incident.status != IncidentStatus::Resolved
                {
                    incident.status = IncidentStatus::Resolved;
                    incident
                        .updates
                        .push((now, format!("Version {version} is live.").into()));
                }
            }
        }
        let result = if succeeds { "is live" } else { "failed" };
        self.notify(
            NotificationKind::Deployments,
            format!("{service_id} {version} {result}"),
            format!("/services/{service_id}/deployments/{version}"),
        );
        false
    }

    pub fn cancel_deployment(&mut self, id: &str) -> Result<Deployment> {
        let now = self.clock.now();
        let deployments = self.db.deployments.iter_mut();
        for deployment in deployments.filter(|deployment| deployment.id == id) {
            if deployment.status == DeploymentStatus::Running {
                deployment.status = DeploymentStatus::Canceled;
                deployment.finished_at = Some(now);
            }
        }
        self.deployment(id)
    }

    /* Members */

    pub fn set_access(&mut self, access: Access) {
        self.db.access = access;
    }

    fn set_members(&mut self, members: Vec<Member>) -> Result<()> {
        if !members.iter().any(|member| member.role == Role::Owner) {
            return Err(ApiError::new("One owner must stay."));
        }
        self.db.members = members;
        Ok(())
    }

    pub fn update_member(&mut self, member: Member) -> Result<()> {
        let mut members = self.db.members.clone();
        for current in members.iter_mut().filter(|current| current.id == member.id) {
            *current = member.clone();
        }
        self.set_members(members)
    }

    pub fn delete_member(&mut self, id: &str) -> Result<()> {
        let mut members = self.db.members.clone();
        members.retain(|member| member.id != id);
        self.set_members(members)
    }

    pub fn invite(&mut self, invitation: Invitation) -> Result<Vec<Member>> {
        let known = |email: &&SharedString| {
            let mut members = self.db.members.iter();
            members.any(|member| member.email == **email)
        };
        let taken: Vec<&str> = invitation
            .emails
            .iter()
            .filter(known)
            .map(AsRef::as_ref)
            .collect();
        if !taken.is_empty() {
            let text = format!("{}: already a member.", taken.join(", "));
            let fields = FieldErrors::from([("emails", text.into())]);
            ApiError::check("The invitation has errors.", fields)?;
        }
        let now = self.clock.now();
        let members: Vec<Member> = invitation
            .emails
            .into_iter()
            .map(|email| Member {
                id: email.clone(),
                name: email.clone(),
                email,
                role: invitation.role,
                online: false,
                two_factor: false,
                last_active_at: now,
                invited: true,
                service_ids: invitation.service_ids.clone(),
            })
            .collect();
        self.db.members.extend(members.iter().cloned());
        Ok(members)
    }

    /* Backups */

    pub fn backup(&self, id: &str) -> Result<Backup> {
        let backup = self.db.backups.iter().find(|backup| backup.id == id);
        backup
            .cloned()
            .ok_or_else(|| ApiError::new(format!("{id} does not exist.")))
    }

    pub fn create_backup(&mut self, service: &Id, kind: BackupKind, size: Option<u64>) -> Backup {
        let previous = self
            .db
            .backups
            .iter()
            .find(|backup| backup.service_id == *service);
        let previous = previous.map(|backup| backup.size);
        let backup = Backup {
            id: self.create_id(service),
            service_id: service.clone(),
            kind,
            size: size.or(previous).unwrap_or(2_400_000),
            created_at: self.clock.now(),
            restore: None,
        };
        self.db.backups.push(backup.clone());
        backup
    }

    pub fn delete_backup(&mut self, id: &str) {
        self.db.backups.retain(|backup| backup.id != id);
    }

    pub fn start_restore(
        &mut self,
        id: &Id,
        target_id: &Id,
        cx: &mut Context<Self>,
    ) -> Result<Backup> {
        if self.backup(id)?.restore.is_some() {
            return Err(ApiError::new("This backup is in use by another restore."));
        }
        let status = self.service(target_id)?.status;
        self.change_service(target_id, |service| service.status = ServiceStatus::Stopped);
        self.set_restore(id, target_id, 0);
        let (backup, target) = (id.clone(), target_id.clone());
        cx.spawn(async move |this, cx| {
            for progress in (10..=100).step_by(10) {
                cx.background_executor().timer(RESTORE_DELAY).await;
                this.update(cx, |this, _| this.set_restore(&backup, &target, progress))
                    .ok();
            }
            this.update(cx, |this, _| {
                this.change_service(&target, |service| service.status = status);
                this.notify(
                    NotificationKind::Backups,
                    format!("{target} is restored"),
                    format!("/services/{target}"),
                );
            })
            .ok();
        })
        .detach();
        self.backup(id)
    }

    fn set_restore(&mut self, id: &Id, target_id: &Id, progress: u32) {
        for backup in self.db.backups.iter_mut().filter(|backup| backup.id == *id) {
            backup.restore = (progress < 100).then(|| Restore {
                target_id: target_id.clone(),
                progress,
            });
        }
    }

    /* Incidents and notifications */

    pub fn update_incident(&mut self, incident: &Incident) {
        for current in &mut self.db.incidents {
            if current.id == incident.id {
                *current = incident.clone();
            }
        }
    }

    pub fn mark_read(&mut self, ids: &[Id]) {
        for notification in &mut self.db.notifications {
            notification.read |= ids.contains(&notification.id);
        }
    }
}
