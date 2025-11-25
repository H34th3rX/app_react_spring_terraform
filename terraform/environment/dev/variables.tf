variable "aws_region" {
  description = "Región de AWS"
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Nombre del proyecto"
  type        = string
  default     = "app-react-spring"
}

variable "environment" {
  description = "Entorno de despliegue"
  type        = string
  default     = "dev"
}

variable "eventbridge_schedule_minutes" {
  description = "Intervalo en minutos para ejecutar Lambda automáticamente"
  type        = number
  default     = 5
}

variable "eventbridge_test_email" {
  description = "Email de prueba para envíos automáticos"
  type        = string
  default     = "heathertaveras2700@gmail.com"
}