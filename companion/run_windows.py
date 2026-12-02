"""Starts the local-only helper and opens its UI in the default browser."""
import runpy
import sys
import threading
import webbrowser
from pathlib import Path

if __name__ == '__main__':
    threading.Timer(1.5, lambda: webbrowser.open('http://localhost:8001/sample-lab.html')).start()
    sys.argv = ['server.py', '--host', '127.0.0.1', '--port', '8001']
    runpy.run_path(str(Path(__file__).with_name('server.py')), run_name='__main__')
