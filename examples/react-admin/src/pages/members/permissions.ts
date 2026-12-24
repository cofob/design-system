export const permissions = [
  { id: "read", label: "See services", description: "Status, traffic, and settings" },
  { id: "logs", label: "Read logs", description: "Live lines and downloads" },
  { id: "deploy", label: "Deploy", description: "Start, cancel, and roll back" },
  { id: "variables", label: "Change variables", description: "Secrets too" },
  { id: "delete", label: "Delete services", description: "With all backups" },
  { id: "backup", label: "Create backups", description: "By hand and by import" },
  { id: "restore", label: "Restore backups", description: "Replaces the data of a service" },
  { id: "members", label: "Manage members", description: "Invitations and roles" },
  { id: "billing", label: "Manage billing", description: "Payment method and invoices" },
];
