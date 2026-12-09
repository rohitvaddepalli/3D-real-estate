import app from "./index";

const port = Number(process.env.PORT ?? 3001);
app.listen(port);
console.log(`Aurevia API running at http://localhost:${app.server?.port ?? port}`);
