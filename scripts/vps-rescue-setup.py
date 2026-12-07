import paramiko, time, sys

HOST = '45.13.232.184'
USER = 'root'
PW = 'bdrHKZplfiYH3s4l!Jd9'
PUBKEY = open(r'C:/Users/User/.ssh/id_rsa.pub').read().strip()

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())

# retry connect for up to ~4 min while rescue boots
deadline = time.time() + 240
last_err = None
while time.time() < deadline:
    try:
        client.connect(HOST, username=USER, password=PW, timeout=15, allow_agent=False, look_for_keys=False)
        break
    except Exception as e:
        last_err = e
        time.sleep(10)
else:
    print('CONNECT FAILED:', last_err)
    sys.exit(1)

def run(cmd):
    stdin, stdout, stderr = client.exec_command(cmd, timeout=120)
    out = stdout.read().decode()
    err = stderr.read().decode()
    return out + err

print('=== connected. rescue id ===')
print(run('cat /etc/os-release | head -2; lsblk -o NAME,SIZE,FSTYPE,MOUNTPOINT | head -20'))
