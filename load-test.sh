#!/bin/bash

URL="https://2jza0o4ei6.execute-api.us-east-1.amazonaws.com/dev/notify/health"

echo "Generando carga intensa..."
echo "Duración: 2 minutos"
echo ""

# Ejecutar 100 peticiones concurrentes durante 2 minutos
for round in {1..20}; do
  echo "Ronda $round/20"
  
  # 50 requests concurrentes por ronda
  for i in {1..50}; do
    curl -s "$URL" > /dev/null &
  done
  
  # Esperar 5 segundos entre rondas
  sleep 5
done

wait

echo ""
echo "Prueba completada"

#para correr (en git bash e.e)
#bash load-test.sh