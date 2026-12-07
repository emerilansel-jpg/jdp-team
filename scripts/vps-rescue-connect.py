import paramiko, time, sys

HOST = '45.13.232.184'
PW = 'bdrHKZplfiYH3s4l!Jd9'

deadline = time.time() + 150
last = None
c = None
connected = False
while time.time() < deadline:
    try:
        c = paramiko.SSHClient()
        c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
        c.connect(HOST, username='root', password=PW, timeout=8, allow_agent=False, look_for_keys=False, banner_timeout=8, auth_timeout=8)
        if c.get_transport() and c.get_transport().is_active():
            connected = True
            break
    except Exception as ex:
        last = type(ex).__name__ + ': ' + str(ex)[:80]
        c = None
        time.sleep(6)

if not connected or not c:
    print('FAILED:', last)
    sys.exit(1)

i, o, e = c.exec_command('echo RESCUE_OK && lsblk -o NAME,SIZE,FSTYPE,MOUNTPOINTS', timeout=20)
print(o.read().decode())
print(e.read().decode())
c.close()
