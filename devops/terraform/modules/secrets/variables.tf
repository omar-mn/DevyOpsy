variable "project_name" {
  type        = string
  description = "Project name prefix for secrets"
}

variable "environment" {
  type        = string
  default     = "prod"
  description = "Deployment environment name"
}

variable "secrets" {
  type = map(object({
    description = string
  }))
  description = "Map of secret logical names to their metadata (values are populated outside Terraform)"
}

variable "recovery_window_in_days" {
  type        = number
  default     = 7
  description = "Number of days Secrets Manager waits before permanently deleting a secret"
}


