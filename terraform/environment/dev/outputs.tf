output "sns_topic_arn" {
  description = "ARN del SNS Topic para emails"
  value       = module.email_service.sns_topic_arn
}

output "api_gateway_url" {
  description = "URL del API Gateway del servicio de email"
  value       = module.email_service.api_gateway_url
}

output "api_key" {
  description = "API Key para el API Gateway de email"
  value       = module.email_service.api_key
  sensitive   = true
}

output "bff_api_gateway_url" {
  description = "URL del API Gateway BFF - Úsalo en el frontend"
  value       = module.api_gateway_bff.api_gateway_url
}

output "lambda_function_name" {
  description = "Nombre de la función Lambda BFF"
  value       = module.api_gateway_bff.lambda_function_name
}

output "lambda_log_group" {
  description = "CloudWatch Log Group de Lambda"
  value       = module.api_gateway_bff.lambda_log_group
}

output "load_test_health_command" {
  description = "Comando para prueba de carga - Health Check"
  value       = "ab -n 500 -c 20 ${module.api_gateway_bff.api_gateway_url}/notify/health"
}

output "frontend_config" {
  description = "Configuración para el frontend"
  value = {
    bff_url = module.api_gateway_bff.api_gateway_url
  }
}

output "eventbridge_rule_name" {
  description = "Nombre de la regla de EventBridge"
  value       = module.eventbridge_scheduler.eventbridge_rule_name
}

output "eventbridge_schedule" {
  description = "Programación de EventBridge"
  value       = module.eventbridge_scheduler.schedule_expression
}

output "eventbridge_info" {
  description = "Información de EventBridge"
  value       = module.eventbridge_scheduler.next_execution_info
}