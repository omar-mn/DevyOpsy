resource "aws_iam_role" "roles" {
  for_each = var.iam_roles

  name = each.value.name
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = each.value.actions
        Principal = {
          Service = each.value.service
        }
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "attachments" {
  for_each = var.role_attachments

  role       = aws_iam_role.roles[each.value.role_key].name
  policy_arn = each.value.policy_arn
}