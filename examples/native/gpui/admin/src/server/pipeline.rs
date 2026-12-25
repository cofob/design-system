use crate::types::{DeploymentStep, Service};

/// The four steps of a deployment with their full output.
pub fn create_steps(service: &Service, version: u32, rollback: bool) -> Vec<DeploymentStep> {
    let (id, region) = (&service.id, service.region.name());
    let settings = &service.settings;
    let image = format!("registry.example.com/{id}:{version}");
    let count = settings.instances;
    let step = |label, command: String, output: Vec<String>| DeploymentStep {
        label,
        command: command.into(),
        output: output.into_iter().map(Into::into).collect(),
    };
    let mut steps = vec![
        step(
            "Build",
            format!("docker build --tag {image} ."),
            vec![
                format!("Cloned {}, branch {}", service.repository, settings.branch),
                "[1/3] npm ci: 412 packages in 9 s".into(),
                "[2/3] npm run build: 1.8 MB in 6 s".into(),
                "[3/3] exported the image: 94 MB".into(),
            ],
        ),
        step(
            "Push",
            format!("docker push {image}"),
            vec![
                "5 layers exist, 2 layers are new".into(),
                "Pushed 11.4 MB".into(),
            ],
        ),
        step(
            "Release",
            format!("berth release {id} --version {version}"),
            (1..=count)
                .map(|index| format!("Instance {index} of {count}: started in {region}"))
                .collect(),
        ),
        step(
            "Check",
            format!("berth check {id}"),
            vec![
                "Found all variables".into(),
                match settings.health_path.as_ref() {
                    "" => "The process answers".into(),
                    path => format!("GET {path}: 200 in 18 ms"),
                },
                format!("Version {version} is live"),
            ],
        ),
    ];
    if rollback {
        // A rollback uses an image that exists already.
        steps.drain(..2);
    }
    steps
}
