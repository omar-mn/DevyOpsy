variable "project_name" {
  type        = string
  description = "Project name for resource tagging"
}

variable "environment" {
  type        = string
  default     = "prod"
  description = "Deployment environment name"
}

variable "domain_name" {
  type        = string
  description = "Primary domain name for the ACM certificate (e.g. hussien.store)"
}

variable "subject_alternative_names" {
  type        = list(string)
  default     = []
  description = "Additional domain names (SANs) to include in the certificate (e.g. www.hussien.store)"
}