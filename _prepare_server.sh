#!/bin/bash 
set -e  
[ -f /swapfile ] || fallocate -l 2G /swapfile 
chmod 600 /swapfile 
mkswap /swapfile || true 
swapon /swapfile || true 
grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab  
yum clean all 
yum makecache  
yum -y install epel-release curl
yum -y install yum-utils || true 
yum -y install nginx firewalld git  
systemctl enable --now nginx 
systemctl enable --now firewalld  
firewall-cmd --permanent --add-service=http 
firewall-cmd --permanent --add-service=https 
firewall-cmd --permanent --add-port=3000/tcp 
firewall-cmd --permanent --add-port=3306/tcp 
firewall-cmd --reload  
curl -fsSL https://rpm.nodesource.com/setup_18.x | bash - 
yum -y install nodejs  
yum -y install mariadb-server 
systemctl enable --now mariadb  
node -v 
npm -v 
mysql --version 

