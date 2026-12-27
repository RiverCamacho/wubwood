"""Serves this folder to this Mac only. Used by "Start Wubwood.command"."""
import functools
import http.server
import os


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # the default of 5 can drop files when the page loads


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *args):
        pass


here = os.path.dirname(os.path.abspath(__file__))
Server(("127.0.0.1", 4747), functools.partial(Handler, directory=here)).serve_forever()
