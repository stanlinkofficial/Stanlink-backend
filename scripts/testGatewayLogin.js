require("dotenv").config();

const http = require("http");
const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question("Admin username: ", username => {
  rl.question("Admin password: ", password => {
    rl.close();

    const data = JSON.stringify({ username, password });

    const req = http.request({
      hostname: "127.0.0.1",
      port: 3000,
      path: "/api/admin/auth/login",
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(data)
      }
    }, res => {
      let body = "";
      res.on("data", chunk => body += chunk);

      res.on("end", () => {
        const result = JSON.parse(body);

        console.log("HTTP:", res.statusCode);
        console.log("Status:", result.status || "Failed");
        console.log("Admin:", result.admin?.username || "N/A");
        console.log("Token received:", Boolean(result.token));
        console.log("Error:", result.error || "None");
      });
    });

    req.on("error", error => console.log("Error:", error.message));
    req.write(data);
    req.end();
  });
});
