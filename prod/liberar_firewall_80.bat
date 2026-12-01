@echo off
chcp 65001 >nul
echo ========================================================
echo  LIBERANDO APENAS PORTAS PUBLICAS HTTP/HTTPS (80 E 443)
echo ========================================================
echo.
netsh advfirewall firewall add rule name="WhatsApp AI - HTTPS Seguro (Porta 443)" dir=in action=allow protocol=TCP localport=443
netsh advfirewall firewall add rule name="WhatsApp AI - HTTP Redirect (Porta 80)" dir=in action=allow protocol=TCP localport=80
echo.
echo [OK] Portas 80 e 443 liberadas (3001 e 3700 permanecem bloqueadas para fora)!
pause
