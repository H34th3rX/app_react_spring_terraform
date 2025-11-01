import json
import logging
import os

# Configurar logging
logger = logging.getLogger()
logger.setLevel(logging.INFO)

def lambda_handler(event, context):
    """
    Función Lambda que procesa mensajes de email desde SQS via SNS
    """
    logger.info("📨 Iniciando procesamiento de mensaje de email")
    
    try:
        # Procesar cada registro (message) en el evento SQS
        for record in event.get('Records', []):
            # El cuerpo del mensaje SQS contiene el mensaje SNS
            sqs_body = record['body']
            message_id = record['messageId']
            
            logger.info(f"🔍 Procesando mensaje SQS ID: {message_id}")
            
            try:
                # Parsear el mensaje SNS desde el cuerpo SQS
                sns_message = json.loads(sqs_body)
                
                # Extraer el mensaje real que está en sns_message['Message']
                if 'Message' in sns_message:
                    # El Message es un string JSON, necesitamos parsearlo también
                    message_content = sns_message['Message']
                    
                    # Limpiar el JSON - escapar caracteres problemáticos
                    cleaned_message = clean_json_string(message_content)
                    
                    try:
                        email_data = json.loads(cleaned_message)
                    except json.JSONDecodeError:
                        # Si falla el parsing, intentar extraer manualmente
                        logger.warning("⚠️ Falló el parsing JSON, intentando extracción manual")
                        email_data = extract_email_data_manually(message_content)
                else:
                    # Formato alternativo
                    email_data = sns_message
                
                # Extraer datos del email con valores por defecto
                to_email = email_data.get('to', '')
                subject = email_data.get('subject', '')
                body = email_data.get('body', '')
                
                # Si no encontramos datos, buscar en atributos del mensaje
                if not to_email or not subject:
                    message_attrs = sns_message.get('MessageAttributes', {})
                    if not to_email and 'to' in message_attrs:
                        to_email = message_attrs['to'].get('Value', '')
                    if not subject and 'subject' in message_attrs:
                        subject = message_attrs['subject'].get('Value', '')
                
                # Validar que tenemos datos mínimos
                if not to_email:
                    to_email = "destinatario-desconocido@example.com"
                    logger.warning("⚠️ Email 'to' no encontrado, usando valor por defecto")
                
                if not subject:
                    subject = "Sin asunto"
                    logger.warning("⚠️ Subject no encontrado, usando valor por defecto")
                
                if not body:
                    body = "Sin contenido"
                    logger.warning("⚠️ Body no encontrado, usando valor por defecto")
                
                # Limpiar el cuerpo de caracteres problemáticos
                body = body.replace('\n', ' ').replace('\r', ' ').strip()
                
                # Simular envío de correo
                logger.info("✉️  ========================================")
                logger.info(f"📧 ENVIANDO CORREO ELECTRÓNICO")
                logger.info(f"🆔 Message ID: {message_id}")
                logger.info(f"➡️  Para: {to_email}")
                logger.info(f"📝 Asunto: {subject}")
                logger.info(f"📄 Mensaje: {body}")
                logger.info("✅ CORREO ENVIADO EXITOSAMENTE")
                logger.info("✉️  ========================================")
                
                # Simular procesamiento
                simulate_email_send(to_email, subject, body)
                
            except Exception as e:
                logger.error(f"❌ Error procesando mensaje individual: {str(e)}")
                continue
                
        return {
            'statusCode': 200,
            'body': json.dumps({
                'message': 'Procesamiento completado',
                'processed_count': len(event.get('Records', [])),
                'success': True
            })
        }
        
    except Exception as e:
        logger.error(f"❌ Error general procesando mensaje: {str(e)}")
        return {
            'statusCode': 500,
            'body': json.dumps({
                'error': f'Error procesando email: {str(e)}',
                'success': False
            })
        }

def clean_json_string(json_string):
    """
    Limpia un string JSON de caracteres problemáticos
    """
    if not isinstance(json_string, str):
        return json_string
        
    # Reemplazar caracteres de control problemáticos
    cleaned = json_string
    # Escapar comillas y caracteres especiales
    cleaned = cleaned.replace('\\n', ' ').replace('\\r', ' ').replace('\\t', ' ')
    # Remover caracteres de control excepto espacios
    cleaned = ''.join(char for char in cleaned if ord(char) >= 32 or char in [' ', '\n', '\t'])
    
    return cleaned

def extract_email_data_manually(message_string):
    """
    Extrae datos de email manualmente del string cuando falla el parsing JSON
    """
    data = {}
    try:
        # Buscar patrones simples en el string
        import re
        
        # Buscar "to": "valor"
        to_match = re.search(r'"to"\s*:\s*"([^"]*)"', message_string)
        if to_match:
            data['to'] = to_match.group(1)
        
        # Buscar "subject": "valor"  
        subject_match = re.search(r'"subject"\s*:\s*"([^"]*)"', message_string)
        if subject_match:
            data['subject'] = subject_match.group(1)
        
        # Buscar "body": "valor"
        body_match = re.search(r'"body"\s*:\s*"([^"]*)"', message_string)
        if body_match:
            data['body'] = body_match.group(1)
            
    except Exception as e:
        logger.error(f"❌ Error en extracción manual: {e}")
    
    return data

def simulate_email_send(to_email, subject, body):
    """
    Simula el envío de un correo electrónico
    """
    logger.info(f"🎯 Simulando envío de correo a: {to_email}")
    logger.info(f"📨 Asunto: {subject}")
    
    # Mostrar solo primeros 100 caracteres del cuerpo en el log
    body_preview = body[:100] + "..." if len(body) > 100 else body
    logger.info(f"📝 Cuerpo: {body_preview}")
    
    # Simular procesamiento exitoso
    logger.info("✅ Simulación de envío completada")
    
    return True