pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    parameters {
        string(name: 'EC2_HOST', defaultValue: '', description: 'EC2 Public IPv4 address or public DNS')
        string(name: 'EC2_USER', defaultValue: 'ubuntu', description: 'SSH user for the EC2 instance')
    }

    environment {
        SSH_CREDENTIALS_ID = 'ec2-ssh-key'
        DEPLOY_DIR = '/var/www/zoom1'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                echo 'Source code checked out from GitHub.'
            }
        }

        stage('Validate static website') {
            steps {
                sh '''
                    set -eu
                    test -f index.html || { echo "ERROR: index.html not found in repository root"; exit 1; }
                    echo "Website files:"
                    find . -maxdepth 2 -type f ! -path './.git/*' -print
                '''
            }
        }

        stage('Check deployment settings') {
            steps {
                script {
                    if (!params.EC2_HOST?.trim()) {
                        error('EC2_HOST is empty. Enter the EC2 Public IPv4 address when starting this build.')
                    }
                    if (!params.EC2_USER?.trim()) {
                        error('EC2_USER is empty. For Ubuntu EC2 use ubuntu.')
                    }
                }
            }
        }

        stage('Deploy to EC2 with Nginx') {
            steps {
                sshagent(credentials: [env.SSH_CREDENTIALS_ID]) {
                    sh '''
                        set -eu
                        mkdir -p "$WORKSPACE/.ssh"
                        chmod 700 "$WORKSPACE/.ssh"
                        ssh-keyscan -H "$EC2_HOST" >> "$WORKSPACE/.ssh/known_hosts" 2>/dev/null
                        chmod 600 "$WORKSPACE/.ssh/known_hosts"

                        tar --exclude='.git' --exclude='Jenkinsfile' -czf - . | \
                          ssh -o BatchMode=yes -o StrictHostKeyChecking=yes \
                          "$EC2_USER@$EC2_HOST" \
                          "sudo mkdir -p '$DEPLOY_DIR' && sudo tar -xzf - -C '$DEPLOY_DIR' && sudo chown -R www-data:www-data '$DEPLOY_DIR' && sudo find '$DEPLOY_DIR' -type d -exec chmod 755 {} \\; && sudo find '$DEPLOY_DIR' -type f -exec chmod 644 {} \\;"

                        ssh -o BatchMode=yes -o StrictHostKeyChecking=yes "$EC2_USER@$EC2_HOST" \
                          "sudo apt-get update -y && sudo apt-get install -y nginx && sudo tee /etc/nginx/sites-available/zoom1 >/dev/null <<'NGINX'
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;
    root $DEPLOY_DIR;
    index index.html;
    location / {
        try_files \\$uri \\$uri/ =404;
    }
}
NGINX
sudo ln -sfn /etc/nginx/sites-available/zoom1 /etc/nginx/sites-enabled/zoom1
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl reload nginx"
                    '''
                }
            }
        }

        stage('Verify deployment') {
            steps {
                sh '''
                    set -eu
                    curl --fail --silent --show-error --retry 10 --retry-delay 3 --retry-connrefused "http://$EC2_HOST/" -o /dev/null
                    echo "SUCCESS: Website is responding at http://$EC2_HOST/"
                '''
            }
        }
    }

    post {
        success {
            echo 'Zoom1 static website deployed successfully.'
        }
        failure {
            echo 'Deployment failed. Open Console Output and check the first error.'
        }
    }
}
