resource "aws_iam_role" "external_secrets" {
  name               = "autodeploy-prod-external-secrets-role"
  assume_role_policy = data.aws_iam_policy_document.eks_pod_identity_trust.json
}

resource "aws_iam_policy" "external_secrets" {
  name = "autodeploy-prod-external-secrets-policy"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "secretsmanager:GetSecretValue",
          "secretsmanager:DescribeSecret",
          "secretsmanager:GetResourcePolicy",
          "secretsmanager:ListSecretVersionIds"
        ]
        Resource = "arn:aws:secretsmanager:us-east-1:376432388940:secret:autodeploy/prod/*"
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "external_secrets" {
  role       = aws_iam_role.external_secrets.name
  policy_arn = aws_iam_policy.external_secrets.arn
}