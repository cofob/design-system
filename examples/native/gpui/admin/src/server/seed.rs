//! The first data. It is the same at each start, except for the times.

use std::collections::BTreeMap;

use jiff::{SignedDuration, Timestamp};

use super::{
    pipeline::create_steps,
    random::Random,
    services::{DAY, HOUR, create_services},
};
use crate::types::{
    Access, Backup, BackupKind, Deployment, DeploymentStatus, Id, Incident, IncidentStatus, Member,
    Notification, NotificationKind, Permission, Role, Service, ServiceStatus, ServiceType,
    Variable,
};

pub const CURRENT_MEMBER: &str = "ines-varga";

const PEOPLE: [(&str, Role); 12] = [
    ("Ines Varga", Role::Owner),
    ("Tomas Lindqvist", Role::Owner),
    ("Adaeze Obi", Role::Admin),
    ("Pavel Hrubec", Role::Admin),
    ("Mira Castellan", Role::Developer),
    ("Jonas Eklund", Role::Developer),
    ("Yuna Takemori", Role::Developer),
    ("Rafael Quental", Role::Developer),
    ("Sanne Dekhuijzen", Role::Developer),
    ("Oleh Marchuk", Role::Developer),
    ("Lucia Benavent", Role::Viewer),
    ("Kofi Asantewaa", Role::Viewer),
];

const MESSAGES: [&str; 10] = [
    "Return 404 for unknown accounts",
    "Update the database driver",
    "Limit uploads to 25 MB",
    "Fix the time zone in exports",
    "Close idle connections after 60 seconds",
    "Add an index for the list by date",
    "Write request IDs to the log",
    "Retry a failed request two times",
    "Remove the old session table",
    "Compress responses larger than 1 kB",
];

const MINUTE: SignedDuration = SignedDuration::from_mins(1);

pub struct Database {
    pub services: Vec<Service>,
    pub deployments: Vec<Deployment>,
    pub variables: BTreeMap<Id, Vec<Variable>>,
    pub members: Vec<Member>,
    pub access: Access,
    pub backups: Vec<Backup>,
    pub incidents: Vec<Incident>,
    pub notifications: Vec<Notification>,
}

impl Database {
    pub fn new(now: Timestamp) -> Self {
        let mut random = Random::new(20);
        let services = create_services(&mut random, now);
        let web = services
            .iter()
            .filter(|service| service.kind == ServiceType::Web);
        let web = web.count();
        Self {
            deployments: create_deployments(&mut random, &services, now),
            variables: services
                .iter()
                .map(|service| (service.id.clone(), create_variables(&mut random, service)))
                .collect(),
            members: create_members(&mut random, now),
            access: create_access(),
            backups: create_backups(&mut random, &services, now),
            incidents: create_incidents(now),
            notifications: create_notifications(now, web),
            services,
        }
    }
}

fn slug(name: &str) -> String {
    name.to_lowercase().replace(' ', "-")
}

fn create_access() -> Access {
    use Permission::{Backup, Billing, Deploy, Logs, Read, Variables};
    let rights = Role::ALL.iter().flat_map(|&role| {
        let permissions = Permission::ALL.iter().copied();
        permissions
            .filter(move |permission| match role {
                Role::Owner => true,
                Role::Admin => *permission != Billing,
                Role::Developer => [Read, Logs, Deploy, Variables, Backup].contains(permission),
                Role::Viewer => *permission == Read,
            })
            .map(move |permission| (role, permission))
    });
    Access(rights.collect())
}

fn create_members(random: &mut Random, now: Timestamp) -> Vec<Member> {
    let mut members: Vec<Member> = PEOPLE
        .iter()
        .enumerate()
        .map(|(index, &(name, role))| Member {
            id: slug(name).into(),
            name: name.into(),
            email: format!("{}@example.com", slug(name).replace('-', ".")).into(),
            role,
            online: index == 0 || random.next() < 0.35,
            two_factor: index == 0 || random.next() < 0.75,
            last_active_at: match index {
                0 => now,
                _ => now - HOUR * random.integer(1, 200) as i32,
            },
            invited: false,
            service_ids: match role {
                Role::Viewer => ["shop", "status", "reports"].map(Id::from).into(),
                _ => Vec::new(),
            },
        })
        .collect();
    for (email, days, service) in [
        ("new.colleague@example.com", 2, None),
        ("contractor@example.net", 5, Some("docs-site")),
    ] {
        members.push(Member {
            id: email.into(),
            name: email.into(),
            email: email.into(),
            role: Role::Developer,
            online: false,
            two_factor: false,
            last_active_at: now - DAY * days,
            invited: true,
            service_ids: service.into_iter().map(Id::from).collect(),
        });
    }
    members
}

fn create_deployments(
    random: &mut Random,
    services: &[Service],
    now: Timestamp,
) -> Vec<Deployment> {
    let mut deployments = Vec::new();
    for service in services {
        // The newest deployment of a failed service did not go live.
        let failing = u32::from(service.status == ServiceStatus::Failed);
        let mut started_at = match failing {
            1 => now - HOUR * 6 - MINUTE * 5,
            _ => service.deployed_at,
        };
        for index in 0..random.integer(4, 9) {
            let version = service.version + failing - index;
            let failed =
                version > service.version || version < service.version && random.next() < 0.1;
            let mut steps = create_steps(service, version, false);
            if failed {
                steps[3].output = missing_database();
            }
            deployments.push(Deployment {
                id: format!("{}-{version}", service.id).into(),
                service_id: service.id.clone(),
                version,
                rollback_to: None,
                commit: random.hex(7).into(),
                message: random.pick(&MESSAGES).into(),
                member_id: slug(random.pick(&PEOPLE[..10]).0).into(),
                status: if failed {
                    DeploymentStatus::Failed
                } else {
                    DeploymentStatus::Succeeded
                },
                started_at,
                finished_at: Some(
                    started_at + SignedDuration::from_secs(random.integer(38, 190).into()),
                ),
                steps,
                step: 3,
            });
            if version > service.version {
                started_at = service.deployed_at;
            } else {
                started_at -= HOUR * random.integer(5, 160) as i32;
                started_at -= MINUTE * random.integer(0, 59) as i32;
            }
        }
    }
    deployments
}

/// The output of a check that fails.
pub fn missing_database() -> Vec<gpui::SharedString> {
    vec![
        "error: DATABASE_URL is not set".into(),
        "The release was stopped".into(),
    ]
}

fn create_variables(random: &mut Random, service: &Service) -> Vec<Variable> {
    let id = &service.id;
    let values = [
        ("LOG_LEVEL", "info".to_string(), false),
        ("PUBLIC_URL", format!("https://{id}.example.com"), false),
        ("SESSION_SECRET", random.hex(32), true),
        (
            "DATABASE_URL",
            format!("postgres://{id}:{}@db.internal/{id}", random.hex(12)),
            true,
        ),
        (
            "CACHE_TTL_SECONDS",
            random.pick(&[30, 60, 300]).to_string(),
            false,
        ),
    ];
    values
        .into_iter()
        .filter(|(key, ..)| *key != "DATABASE_URL" || service.status != ServiceStatus::Failed)
        .map(|(key, value, secret)| Variable {
            id: format!("{id}-{key}").into(),
            key: key.into(),
            value: value.into(),
            secret,
        })
        .collect()
}

fn create_backups(random: &mut Random, services: &[Service], now: Timestamp) -> Vec<Backup> {
    let mut backups = Vec::new();
    for service in services
        .iter()
        .filter(|service| service.kind == ServiceType::Web)
    {
        let size = f64::from(random.integer(4, 900)) * 1_000_000.;
        let size = size * if random.next() < 0.2 { 9. } else { 1. };
        for index in 0..3 {
            backups.push(Backup {
                id: format!("{}-backup-{}", service.id, 3 - index).into(),
                service_id: service.id.clone(),
                kind: if index == 1 && random.next() < 0.5 {
                    BackupKind::Manual
                } else {
                    BackupKind::Scheduled
                },
                size: (size * (1. - f64::from(index) * 0.013)).round() as u64,
                created_at: now - DAY * index - MINUTE * random.integer(60, 360) as i32,
                restore: None,
            });
        }
    }
    backups
}

fn create_incidents(now: Timestamp) -> Vec<Incident> {
    let missing = "The check failed: DATABASE_URL is not set.";
    let incident = |id: &'static str, service: &'static str, title: &'static str| Incident {
        id: id.into(),
        service_id: service.into(),
        title: title.into(),
        status: IncidentStatus::Open,
        started_at: now - HOUR * 6,
        updates: vec![(now - HOUR * 6, missing.into())],
    };
    let mut worker = incident("ocr-worker-down", "ocr-worker", "ocr-worker does not start");
    worker.status = IncidentStatus::Acknowledged;
    worker
        .updates
        .push((now - HOUR * 5, "Pavel Hrubec works on it.".into()));
    vec![
        incident("exports-down", "exports", "exports does not start"),
        worker,
        Incident {
            status: IncidentStatus::Resolved,
            started_at: now - DAY * 2,
            updates: vec![
                (
                    now - DAY * 2,
                    "The 95th percentile is above 2 seconds.".into(),
                ),
                (
                    now - DAY * 2 + MINUTE * 41,
                    "A second instance runs. The time is normal again.".into(),
                ),
            ],
            ..incident("search-slow", "search", "search answers slowly")
        },
    ]
}

fn create_notifications(now: Timestamp, backups: usize) -> Vec<Notification> {
    let notification =
        |id: &'static str, kind, title: String, path: &'static str, hours: i32| Notification {
            id: id.into(),
            kind,
            title: title.into(),
            path: path.into(),
            created_at: now - HOUR * hours,
            read: kind == NotificationKind::Backups,
        };
    let (incidents, exports) = (NotificationKind::Incidents, "exports does not start".into());
    let complete = format!("{backups} scheduled backups are complete");
    vec![
        notification("n1", incidents, exports, "/services/exports", 6),
        notification(
            "n2",
            incidents,
            "ocr-worker does not start".into(),
            "/services/ocr-worker",
            6,
        ),
        notification("n3", NotificationKind::Backups, complete, "/backups", 9),
    ]
}
