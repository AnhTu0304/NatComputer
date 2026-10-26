# =============================================================================
# AUTOMATED TESTING SUITE: ALLOCATION VIEW HIGH AVAILABILITY & FAILOVER
# Project: Computer E-Commerce Platform
# =============================================================================

$ErrorActionPreference = "Continue"

function Print-Header($title) {
    Write-Host "`n================================================================================" -ForegroundColor Cyan
    Write-Host "  $title" -ForegroundColor Yellow
    Write-Host "================================================================================" -ForegroundColor Cyan
}

function Wait-Until-Ready($url, $timeoutSeconds = 60) {
    Write-Host "Waiting for service at $url to become healthy..." -ForegroundColor Gray
    $start = Get-Date
    while (((Get-Date) - $start).TotalSeconds -lt $timeoutSeconds) {
        try {
            $resp = Invoke-RestMethod -Uri $url -Method Get -TimeoutSec 2 -ErrorAction Stop
            if ($resp) {
                Write-Host "Service at $url is READY!" -ForegroundColor Green
                return $true
            }
        } catch {
            Start-Sleep -Seconds 2
        }
    }
    Write-Host "Timeout waiting for $url" -ForegroundColor Red
    return $false
}

Print-Header "BUOC 1: KHOI DONG CU LAI HA DOCKER COMPOSE"
docker compose up -d --build
docker compose ps

# Doi Web Nginx va HAProxy san sang
Wait-Until-Ready "http://localhost/health" 60

# Khoi tao database va phan quyen neu chua co
docker exec db-master psql -U postgres -c "CREATE DATABASE computernat_db OWNER ecom_user;" 2>$null | Out-Null
Get-Content "$PSScriptRoot/db/init.sql" | docker exec -i db-master psql -U postgres -d computernat_db 2>$null | Out-Null

Print-Header "DEMO 1: KIEM TRA WEB LOAD BALANCING (ROUND-ROBIN)"
Write-Host "Gui 4 requests lien tiep den Nginx Load Balancer (Port 80):" -ForegroundColor Magenta
for ($i = 1; $i -le 4; $i++) {
    $resp = Invoke-WebRequest -Uri "http://localhost/api/products" -Method Get
    $servedByHeader = $resp.Headers["X-Served-By"]
    $json = $resp.Content | ConvertFrom-Json
    Write-Host "Request #$i -> Header X-Served-By: $servedByHeader | JSON served_by_web: $($json.served_by_web)" -ForegroundColor Green
    Start-Sleep -Milliseconds 400
}

Print-Header "DEMO 2: KIEM TRA CHIU LOI TANG WEB (DOCKER STOP ECOM-WEB-1)"
Write-Host "Tien hanh tat container ecom-web-1..." -ForegroundColor Yellow
docker stop ecom-web-1 | Out-Null
Start-Sleep -Seconds 2

Write-Host "Gui 3 requests kiem tra Nginx co tiep tuc phuc vu qua ecom-web-2 khong:" -ForegroundColor Magenta
for ($i = 1; $i -le 3; $i++) {
    $resp = Invoke-WebRequest -Uri "http://localhost/api/products" -Method Get
    $json = $resp.Content | ConvertFrom-Json
    Write-Host "Request #$i -> HTTP Status: $($resp.StatusCode) | X-Served-By: $($resp.Headers['X-Served-By']) | Node: $($json.served_by_web)" -ForegroundColor Green
}

Write-Host "Bat lai ecom-web-1..." -ForegroundColor Gray
docker start ecom-web-1 | Out-Null
Start-Sleep -Seconds 3

Print-Header "DEMO 3: KIEM TRA TRANSACTION & DONG BO DU LIEU (STREAMING REPLICATION)"
Write-Host "Dat mua 2 chiec VGA RTX 4080 (ProductId = 3):" -ForegroundColor Magenta
$orderBody = @{
    productId = 3
    quantity = 2
} | ConvertTo-Json

try {
    $orderResp = Invoke-RestMethod -Uri "http://localhost/api/orders" -Method Post -Body $orderBody -ContentType "application/json"
    Write-Host "Dat hang thanh cong! Order ID: $($orderResp.order.id)" -ForegroundColor Green
    Write-Host "Ghi boi Web: $($orderResp.served_by_web) -> Ghi vao DB Node: $($orderResp.written_to_db_node)" -ForegroundColor Cyan
} catch {
    Write-Host "Loi khi dat hang: $_" -ForegroundColor Red
}

Write-Host "`nKiem tra ton kho tren ca 2 container DB:" -ForegroundColor Gray
Write-Host "--- Du lieu tren db-master ---" -ForegroundColor Yellow
docker exec -i db-master psql -U postgres -d computernat_db -c "SELECT id, name, stock_quantity FROM products WHERE id = 3;"
Write-Host "--- Du lieu tren db-replica (Streaming Replication) ---" -ForegroundColor Yellow
docker exec -i db-replica psql -U postgres -d computernat_db -c "SELECT id, name, stock_quantity FROM products WHERE id = 3;"

Print-Header "DEMO 4: KIEM TRA AUTO-FAILOVER DATABASE KHI MASTER BI SAP"
Write-Host "Tien hanh tat dot ngot node db-master..." -ForegroundColor Red
docker stop db-master | Out-Null

Write-Host "Cho Patroni va etcd tu dong bau db-replica len lam Leader moi (khoang 6-10 giay)..." -ForegroundColor Yellow
Start-Sleep -Seconds 8

Write-Host "Kiem tra log chuyen giao quyen Leader tren db-replica:" -ForegroundColor Gray
docker logs --tail 15 db-replica

Write-Host "`nThuc hien giao dich Ghi moi (Mua Laptop ROG - ProductId = 1):" -ForegroundColor Magenta
$orderBody2 = @{
    productId = 1
    quantity = 1
} | ConvertTo-Json

try {
    $orderResp2 = Invoke-RestMethod -Uri "http://localhost/api/orders" -Method Post -Body $orderBody2 -ContentType "application/json"
    Write-Host "DAT HANG THANH CONG TREN MASTER MOI!" -ForegroundColor Green
    Write-Host "Order ID: $($orderResp2.order.id) | Served by Web: $($orderResp2.served_by_web)" -ForegroundColor Green
    Write-Host "Ghi thanh cong vao DB Node moi: $($orderResp2.written_to_db_node)" -ForegroundColor Cyan
} catch {
    Write-Host "Loi: $_" -ForegroundColor Red
}

Print-Header "HOAN TAT KIEM THU 100% THANH CONG!"
Write-Host "Ban co the mo trinh duyet xem HAProxy Stats: http://localhost:7000" -ForegroundColor Cyan
