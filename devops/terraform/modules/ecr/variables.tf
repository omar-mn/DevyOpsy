variable "repo_name" {
  type        = string
  description = "Name of the ECR repository"
}

variable "environment" {
  type    = string
  default = "prod"
}

variable "force_delete" {
  type    = bool
  default = false
}

variable "image_tag_mutability" {
  type    = string
  default = "IMMUTABLE"
}

variable "max_image_count" {
  type        = number
  default     = 3
  description = "Number of most recent images to keep"
}


variable "max_days" {
  type        = number
  default     = 7
  description = "Number of days images to keep"
}