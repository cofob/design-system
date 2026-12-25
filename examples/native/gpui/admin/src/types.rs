use gpui::SharedString;
use jiff::Timestamp;
use serde::{Deserialize, Serialize};

pub type Id = SharedString;

/// Values with fixed names, for texts, filters, and saved settings.
macro_rules! names {
    ($(#[$meta:meta])* $name:ident { $($value:ident = $text:literal),+ $(,)? }) => {
        $(#[$meta])*
        #[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
        pub enum $name {
            $(#[serde(rename = $text)] $value),+
        }

        impl $name {
            pub const ALL: &[Self] = &[$(Self::$value),+];

            pub const fn name(self) -> &'static str {
                match self {
                    $(Self::$value => $text),+
                }
            }

            pub fn find(name: &str) -> Option<Self> {
                Self::ALL.iter().copied().find(|value| value.name() == name)
            }
        }
    };
}

names!(ServiceStatus { Failed = "failed", Running = "running", Stopped = "stopped" });
names!(ServiceType { Web = "web", Worker = "worker", Cron = "cron" });
names!(Region {
    Helsinki = "Helsinki",
    Frankfurt = "Frankfurt",
    Ashburn = "Ashburn",
    Singapore = "Singapore",
});

pub const MEMORY_SIZES: [u32; 5] = [256, 512, 1024, 2048, 4096];
/// Megabytes that all instances together can use.
pub const MEMORY_LIMIT: u32 = 65_536;

/// Traffic of one hour.
#[derive(Clone, Copy, Debug)]
pub struct Hour {
    pub time: Timestamp,
    pub requests: u32,
    pub errors: u32,
}

#[derive(Clone, Copy, Debug)]
pub struct UptimeDay {
    pub time: Timestamp,
    pub downtime_minutes: u32,
}

#[derive(Clone, Debug)]
pub struct Service {
    /// The name. It is unique and does not change.
    pub id: Id,
    pub kind: ServiceType,
    pub region: Region,
    pub status: ServiceStatus,
    pub repository: SharedString,
    pub settings: ServiceSettings,
    pub version: u32,
    pub deployed_at: Timestamp,
    /// 95th percentile of the response time in milliseconds.
    pub latency: u32,
    /// The last seven days, from the oldest to the newest hour.
    pub hours: Vec<Hour>,
    /// The last 90 days, from the oldest to the newest day.
    pub uptime: Vec<UptimeDay>,
}

#[derive(Clone, Debug)]
pub struct ServiceSettings {
    pub branch: SharedString,
    pub description: SharedString,
    pub auto_deploy: bool,
    pub instances: u32,
    /// Megabytes for each instance.
    pub memory: u32,
    pub health_path: SharedString,
}

pub struct NewService {
    pub id: Id,
    pub kind: ServiceType,
    pub region: Region,
    pub repository: SharedString,
}

names!(DeploymentStatus {
    Running = "running",
    Succeeded = "succeeded",
    Failed = "failed",
    Canceled = "canceled",
});

#[derive(Clone, Debug)]
pub struct DeploymentStep {
    pub label: &'static str,
    pub command: SharedString,
    pub output: Vec<SharedString>,
}

#[derive(Clone, Debug)]
pub struct Deployment {
    pub id: Id,
    pub service_id: Id,
    pub version: u32,
    /// Version that a rollback starts again.
    pub rollback_to: Option<u32>,
    pub commit: SharedString,
    pub message: SharedString,
    pub member_id: Id,
    pub status: DeploymentStatus,
    pub started_at: Timestamp,
    pub finished_at: Option<Timestamp>,
    pub steps: Vec<DeploymentStep>,
    /// Index of the step that runs, or of the last step that ran.
    pub step: usize,
}

names!(LogLevel { Debug = "debug", Info = "info", Warn = "warn", Error = "error" });

#[derive(Clone, Debug)]
pub struct LogEntry {
    pub id: u64,
    pub time: Timestamp,
    pub level: LogLevel,
    pub text: SharedString,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Variable {
    pub id: Id,
    pub key: SharedString,
    pub value: SharedString,
    pub secret: bool,
}

names!(Role { Owner = "owner", Admin = "admin", Developer = "developer", Viewer = "viewer" });

#[derive(Clone, Debug)]
pub struct Member {
    pub id: Id,
    pub name: SharedString,
    pub email: SharedString,
    pub role: Role,
    pub online: bool,
    pub two_factor: bool,
    pub last_active_at: Timestamp,
    /// An invitation that nobody accepted yet.
    pub invited: bool,
    /// Services that the member can open. An empty list means all services.
    pub service_ids: Vec<Id>,
}

pub struct Invitation {
    pub emails: Vec<SharedString>,
    pub role: Role,
    pub service_ids: Vec<Id>,
}

names!(Permission {
    Read = "read",
    Logs = "logs",
    Deploy = "deploy",
    Variables = "variables",
    Delete = "delete",
    Backup = "backup",
    Restore = "restore",
    Members = "members",
    Billing = "billing",
});

/// The rights of each role.
#[derive(Clone, Debug, PartialEq)]
pub struct Access(pub Vec<(Role, Permission)>);

impl Access {
    pub fn allows(&self, role: Role, permission: Permission) -> bool {
        self.0.contains(&(role, permission))
    }

    pub fn set(&mut self, role: Role, permission: Permission, allowed: bool) {
        self.0.retain(|right| *right != (role, permission));
        if allowed {
            self.0.push((role, permission));
        }
    }
}

names!(BackupKind { Scheduled = "scheduled", Manual = "manual", Imported = "imported" });

#[derive(Clone, Debug)]
pub struct Restore {
    pub target_id: Id,
    pub progress: u32,
}

#[derive(Clone, Debug)]
pub struct Backup {
    pub id: Id,
    pub service_id: Id,
    pub kind: BackupKind,
    /// In bytes.
    pub size: u64,
    pub created_at: Timestamp,
    /// The restore that runs now.
    pub restore: Option<Restore>,
}

names!(IncidentStatus { Open = "open", Acknowledged = "acknowledged", Resolved = "resolved" });

#[derive(Clone, Debug)]
pub struct Incident {
    pub id: Id,
    pub service_id: Id,
    pub title: SharedString,
    pub status: IncidentStatus,
    pub started_at: Timestamp,
    pub updates: Vec<(Timestamp, SharedString)>,
}

names!(NotificationKind { Deployments = "deployments", Backups = "backups", Incidents = "incidents" });

#[derive(Clone, Debug)]
pub struct Notification {
    pub id: Id,
    pub kind: NotificationKind,
    pub title: SharedString,
    pub path: SharedString,
    pub created_at: Timestamp,
    pub read: bool,
}
