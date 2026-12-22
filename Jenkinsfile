pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    parameters {
        string(name: 'EC2_HOST', defaultValue: '13.206.243.52', description: 'EC2 Public IPv4 address or public DNS')
        string(name: 'EC2_USER', defaultValue: 'ec2-user', description: 'EC2 SSH user')
    }

    environment {
        SSH_CREDENTIALS_ID = '12345'
        DEPLOY_DIR = '/var/www/zoom1'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                echo 'Source code checked out from GitHub.'
            }
        }

        stage('Validate website') {
            steps {
                sh '''
                    set -eu
                    test -f index.html || { echo "ERROR: index.html not found in repository root"; exit 1; }
                    echo "Static website files verified."
                '''
            }
        }

        stage('Validate parameters') {
            steps {
                script {
                    if (!params.EC2_HOST?.trim()) {
                        error('Enter the EC2 Public IPv4 address in Build with Parameters.')
                    }
                    if (!params.EC2_USER?.trim()) {
                        error('EC2_USER is required. Use ec2-user for Amazon Linux.')
                    }
                }
            }
        }

        stage('Deploy to EC2') {
            steps {
                sshagent(credentials: [env.SSH_CREDENTIALS_ID]) {
                    sh '''
                        set -eu
                        mkdir -p "$WORKSPACE/.ssh"
                        chmod 700 "$WORKSPACE/.ssh"
                        ssh-keyscan -t ed25519,ecdsa,rsa -H "$EC2_HOST" >> "$WORKSPACE/.ssh/known_hosts" 2>/dev/null
                        chmod 600 "$WORKSPACE/.ssh/known_hosts"

                        cat > "$WORKSPACE/zoom1-nginx.conf" <<'NGINX'
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;
    root /var/www/zoom1;
    index index.html;
    location / {
        try_files $uri $uri/ =404;
    }
}
NGINX

                        scp -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile="$WORKSPACE/.ssh/known_hosts" "$WORKSPACE/zoom1-nginx.conf" "$EC2_USER@$EC2_HOST:/tmp/zoom1-nginx.conf"

                        ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile="$WORKSPACE/.ssh/known_hosts" "$EC2_USER@$EC2_HOST" \
                          "sudo dnf install -y nginx && sudo mkdir -p '$DEPLOY_DIR'"

                        tar --exclude='.git' --exclude='Jenkinsfile' --exclude='zoom1-nginx.conf' -czf - . | \
                          ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile="$WORKSPACE/.ssh/known_hosts" "$EC2_USER@$EC2_HOST" \
                          "sudo tar -xzf - -C '$DEPLOY_DIR' && sudo chown -R nginx:nginx '$DEPLOY_DIR' && sudo chmod -R a+rX '$DEPLOY_DIR'"

                        ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile="$WORKSPACE/.ssh/known_hosts" "$EC2_USER@$EC2_HOST" \
                          "sudo install -m 644 /tmp/zoom1-nginx.conf /etc/nginx/conf.d/zoom1.conf && sudo nginx -t && sudo systemctl enable --now nginx && sudo systemctl reload nginx"
                    '''
                }
            }
        }

        stage('Verify website') {
            steps {
                sh '''
                    set -eu
                    curl --fail --silent --show-error --retry 10 --retry-delay 3 --retry-connrefused "http://$EC2_HOST/" -o /dev/null
                    echo "SUCCESS: http://$EC2_HOST/ is responding."
                '''
            }
        }
    }

    post {
        success {
            echo 'Zoom1 static website deployed successfully.'
        }
        failure {
            echo 'Deployment failed. Check Console Output for the first error.'
        }
    }
}
