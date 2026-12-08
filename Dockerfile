FROM node:20-alpine

WORKDIR /app

# Install Python for backend
RUN apk add --no-cache python3 py3-pip

# Copy package files
COPY package*.json ./
COPY ["Team Hearth/package*.json", "Team Hearth/"]
COPY ["worker/package*.json", "worker/"]

# Install dependencies
RUN npm ci --omit=dev
RUN cd Team\ Hearth && npm ci --omit=dev
RUN cd worker && npm ci --omit=dev

# Copy source
COPY . .

# Build frontend
RUN cd Team\ Hearth && npm run build

# Expose port
EXPOSE 3000

# Start command
CMD ["npm", "run", "start:server"]