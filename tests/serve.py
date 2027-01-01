# python tests/serve.py [порт=8123] — локальний сервер гри. Це звичайний http.server, лише з довшою чергою:
# стандартні 5 з'єднань замало, коли браузер вантажить понад 130 модулів, — зайвим відмовляє, і гра зависає на заставці
import os, runpy, socketserver, sys

socketserver.TCPServer.request_queue_size = 128
sys.argv = ['http.server', sys.argv[1] if len(sys.argv) > 1 else '8123', '--directory', os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
runpy.run_module('http.server', run_name='__main__')
