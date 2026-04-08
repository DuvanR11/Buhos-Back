# ETAPA 1: Construcción
FROM node:20-alpine AS builder

WORKDIR /app

# Copiamos archivos de dependencias
COPY package*.json ./
COPY prisma ./prisma/

# Instalamos TODAS las dependencias (necesarias para compilar)
RUN npm install

# Copiamos el resto del código
COPY . .

# Generamos el cliente de Prisma y compilamos NestJS
RUN npx prisma generate
RUN npm run build

# ETAPA 2: Producción
FROM node:20-alpine AS production

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/

# Solo instalamos dependencias de producción
RUN npm install --only=production
RUN npx prisma generate

# Copiamos los archivos compilados de la etapa anterior
COPY --from=builder /app/dist ./dist

# Exponemos el puerto de NestJS
EXPOSE 3000

# Comando para iniciar la aplicación en producción
CMD ["npm", "run", "start:prod"]