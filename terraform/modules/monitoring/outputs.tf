output "dashboard_name" {
  description = "Nombre del CloudWatch Dashboard"
  value       = aws_cloudwatch_dashboard.main.dashboard_name
}

output "api_5xx_alarm_arn" {
  description = "ARN de la alarma de errores 5XX del API Gateway"
  value       = aws_cloudwatch_metric_alarm.api_gateway_5xx.arn
}

output "lambda_errors_alarm_arn" {
  description = "ARN de la alarma de errores Lambda"
  value       = aws_cloudwatch_metric_alarm.lambda_errors.arn
}

output "lambda_throttles_alarm_arn" {
  description = "ARN de la alarma de throttles Lambda"
  value       = aws_cloudwatch_metric_alarm.lambda_throttles.arn
}