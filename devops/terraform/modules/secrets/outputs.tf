output "secret_arns" {
  value = {
    for key, secret in aws_secretsmanager_secret.this :
    key => secret.arn
  }
  description = "Map of secret logical names to their AWS Secrets Manager ARNs"
}

output "secret_names" {
  value = {
    for key, secret in aws_secretsmanager_secret.this :
    key => secret.name
  }
  description = "Map of secret logical names to their AWS Secrets Manager full names"
}