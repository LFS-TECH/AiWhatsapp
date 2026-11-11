@echo off
chcp 65001 >nul
echo ========================================================
echo  LIBERANDO PORTAS HTTP/HTTPS 80, 443 E 3700 NO FIREWALL
echo ========================================================
echo.
netsh advfirewall firewall add rule name="WhatsApp AI - HTTPS Seguro (Porta 443)" dir=in action=allow protocol=TCP localport=443
netsh advfirewall firewall add rule name="WhatsApp AI - Web Corporativo (Porta 80, 3700 e 3001)" dir=in action=allow protocol=TCP localport=80,3700,3001
echo.
echo [OK] Portas liberadas com sucesso!
pause
