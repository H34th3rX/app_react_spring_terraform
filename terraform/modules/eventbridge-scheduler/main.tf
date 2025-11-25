resource "aws_cloudwatch_event_rule" "lambda_schedule" {
  name                = "${var.project_name}-${var.environment}-email-schedule"
  description         = "Ejecuta Lambda de email automáticamente cada ${var.schedule_minutes} minutos"
  schedule_expression = "rate(${var.schedule_minutes} minutes)"

  tags = {
    Name        = "${var.project_name}-${var.environment}-email-schedule"
    Project     = var.project_name
    Environment = var.environment
    Purpose     = "Automatización y paralelismo"
  }
}

resource "aws_cloudwatch_event_target" "lambda" {
  rule      = aws_cloudwatch_event_rule.lambda_schedule.name
  target_id = "EmailLambdaTarget"
  arn       = var.lambda_function_arn

  input = jsonencode({
    source  = "eventbridge-scheduler"
    action  = "send-scheduled-email"
    message = {
      to      = var.test_email
      subject = "Correo Automático - EventBridge ${var.schedule_minutes}min"
      body    = "Este correo fue enviado automáticamente por EventBridge cada ${var.schedule_minutes} minutos. Timestamp: $${timestamp}"
    }
  })
}

resource "aws_lambda_permission" "allow_eventbridge" {
  statement_id  = "AllowExecutionFromEventBridge"
  action        = "lambda:InvokeFunction"
  function_name = var.lambda_function_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.lambda_schedule.arn
}

resource "aws_cloudwatch_metric_alarm" "eventbridge_failures" {
  alarm_name          = "${var.project_name}-${var.environment}-eventbridge-failures"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "1"
  metric_name         = "FailedInvocations"
  namespace           = "AWS/Events"
  period              = "300"
  statistic           = "Sum"
  threshold           = "3"
  alarm_description   = "Alarma cuando EventBridge falla al invocar Lambda"

  dimensions = {
    RuleName = aws_cloudwatch_event_rule.lambda_schedule.name
  }

  tags = {
    Name        = "${var.project_name}-${var.environment}-eventbridge-failures"
    Project     = var.project_name
    Environment = var.environment
  }
}