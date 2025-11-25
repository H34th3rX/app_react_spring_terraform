variable "project_name" {
  description = "Nombre del proyecto"
  type        = string
}

variable "environment" {
  description = "Entorno de despliegue"
  type        = string
}

variable "lambda_function_name" {
  description = "Nombre de la función Lambda a invocar"
  type        = string
}

variable "lambda_function_arn" {
  description = "ARN de la función Lambda a invocar"
  type        = string
}

variable "schedule_minutes" {
  description = "Intervalo en minutos para ejecutar la Lambda"
  type        = number
  default     = 5
}

variable "test_email" {
  description = "Email de prueba para envíos automáticos"
  type        = string
  default     = "test@ejemplo.com"
}