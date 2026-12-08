resource "aws_iam_role" "ebs_csi" {
  name               = "autodeploy-ebs-csi-${var.environment}"
  assume_role_policy = data.aws_iam_policy_document.eks_pod_identity_trust.json
}

resource "aws_iam_role_policy_attachment" "ebs_csi" {
  role       = aws_iam_role.ebs_csi.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonEBSCSIDriverPolicy"
}