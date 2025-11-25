output "eventbridge_rule_name" {
  description = "Nombre de la regla de EventBridge"
  value       = aws_cloudwatch_event_rule.lambda_schedule.name
}

output "eventbridge_rule_arn" {
  description = "ARN de la regla de EventBridge"
  value       = aws_cloudwatch_event_rule.lambda_schedule.arn
}

output "schedule_expression" {
  description = "Expresión de programación"
  value       = aws_cloudwatch_event_rule.lambda_schedule.schedule_expression
}

output "next_execution_info" {
  description = "Información sobre próxima ejecución"
  value       = "Lambda se ejecutará cada ${var.schedule_minutes} minutos automáticamente"
}

