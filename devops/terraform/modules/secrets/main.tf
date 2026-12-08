resource "aws_secretsmanager_secret" "this" {
  for_each = var.secrets

  name                    = "${var.project_name}/${var.environment}/${each.key}"
  description             = each.value.description
  recovery_window_in_days = var.recovery_window_in_days

  tags = {
    Environment = var.environment
    Project     = var.project_name
    Service     = each.key
    ManagedBy   = "terraform"
  }
    lifecycle {
    prevent_destroy = true
  }
}