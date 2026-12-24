import json
import unittest
import threading
from http.client import HTTPConnection
import server


class AgentTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.api=server.ThreadingHTTPServer(("127.0.0.1",0),server.Handler)
        threading.Thread(target=cls.api.serve_forever,daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.api.shutdown()
        cls.api.server_close()

    def api_call(self,q,token=server.TOKEN):
        conn=HTTPConnection(*self.api.server_address,timeout=3)
        conn.request("POST","/v1/ask",json.dumps({"question":q}).encode(),
                     {"Authorization":"Bearer "+token,"Content-Type":"application/json"})
        response=conn.getresponse()
        body=json.loads(response.read())
        conn.close()
        return response.status,body

    def test_auth(self):
        self.assertEqual(self.api_call("tasks","invalid")[0],401)

    def test_invalid_input(self):
        for value in ["",{},"a"*401,None]:
            self.assertEqual(self.api_call(value)[0],400)

    def test_questions(self):
        for q,label in [("मला आजची कामे दाखव","tasks"),("how much have i spent","expenses"),
                        ("aajcha havaman","weather"),("माझा नफा किती","balance"),
                        ("show a market comparison","market"),("my crops","crops"),
                        ("काम जोडा","newtask"),("schedule my day","plan"),
                        ("पिकाला कोणता रोग झाला","unknown"),("tomato disease","unknown"),("xyz","unknown")]:
            with self.subTest(q=q):
                status,body=self.api_call(q)
                self.assertEqual(status,200)
                self.assertEqual(body["intent"],label)

if __name__=="__main__":
    unittest.main()
