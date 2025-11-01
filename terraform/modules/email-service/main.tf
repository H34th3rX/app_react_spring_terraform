# SNS Topic para emails
resource "aws_sns_topic" "email_topic" {
  name = "${var.project_name}-${var.environment}-email-topic"
  
  tags = {
    Project     = var.project_name
    Environment = var.environment
    Service     = "email"
  }
}

# SQS Queue para emails
resource "aws_sqs_queue" "email_queue" {
  name = "${var.project_name}-${var.environment}-email-queue"
  
  # Configuración para integración con SNS
  visibility_timeout_seconds = 300
  message_retention_seconds  = 345600  # 4 días
  max_message_size           = 262144  # 256KB
  
  tags = {
    Project     = var.project_name
    Environment = var.environment
    Service     = "email"
  }
}

# Dead Letter Queue
resource "aws_sqs_queue" "email_dlq" {
  name = "${var.project_name}-${var.environment}-email-dlq"
  
  message_retention_seconds = 1209600  # 14 días
  
  tags = {
    Project     = var.project_name
    Environment = var.environment
    Service     = "email-dlq"
  }
}

# Política de redrive para la cola principal
resource "aws_sqs_queue_redrive_policy" "email_queue" {
  queue_url = aws_sqs_queue.email_queue.id
  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.email_dlq.arn
    maxReceiveCount     = 3
  })
}

# Suscripción de SQS a SNS
resource "aws_sns_topic_subscription" "email_sqs_subscription" {
  topic_arn = aws_sns_topic.email_topic.arn
  protocol  = "sqs"
  endpoint  = aws_sqs_queue.email_queue.arn
}

# Política para permitir que SNS publique en SQS
resource "aws_sqs_queue_policy" "email_queue_policy" {
  queue_url = aws_sqs_queue.email_queue.id
  
  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [
      {
        Effect = "Allow",
        Principal = "*",
        Action = "sqs:SendMessage",
        Resource = aws_sqs_queue.email_queue.arn,
        Condition = {
          ArnEquals = {
            "aws:SourceArn" = aws_sns_topic.email_topic.arn
          }
        }
      }
    ]
  })
}