FROM node:20-alpine

WORKDIR /app

# Install Python and build tools for backend
RUN apk add --no-cache python3 py3-pip gcc g++ make

# Copy package files
COPY package*.json ./
COPY ["Team Hearth/package*.json", "Team Hearth/"]
COPY ["worker/package*.json", "worker/"]

# Install Node.js dependencies
RUN npm ci --omit=dev
RUN cd "Team Hearth" && npm ci
RUN cd worker && npm ci --omit=dev

# Copy Python requirements and install Python dependencies
COPY requirements.txt ./
COPY pyproject.toml ./
RUN pip3 install --no-cache-dir -r requirements.txt

# Copy source
COPY . .

# Build frontend
RUN cd "Team Hearth" && npm run build

# Expose port
EXPOSE 3000

# Start command
CMD ["npm", "run", "start:server"]
