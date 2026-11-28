import type { Server as HttpServer } from "node:http";
import { closeDatabase } from "../db/index.js";
import { METACONFIG } from "../metaconfig/index.js";
import { App } from "./App.js";

export class Server {
  private readonly app: App;
  private readonly port: number;
  private httpServer: HttpServer | null = null;

  constructor() {
    this.app = new App();
    this.port = METACONFIG.server.port;
  }

  public async start(): Promise<void> {
    const httpServer = this.app.instance.listen(this.port, () => {
      console.log(`Servidor corriendo en el puerto ${this.port}`);
    });

    this.httpServer = httpServer;

    // `listen` falla de forma asíncrona (ej. EADDRINUSE): sin este handler el
    // proceso muere con un stack trace crudo en lugar de un mensaje útil.
    httpServer.on("error", (error: NodeJS.ErrnoException) => {
      console.error("Error al iniciar el servidor:", error.message);
      process.exit(1);
    });

    this.registerShutdownHandlers();
  }

  /**
   * Cierre ordenado: deja de aceptar peticiones y cierra el pool de MySQL.
   * Sin esto, cada reinicio en desarrollo deja conexiones colgadas.
   */
  private registerShutdownHandlers(): void {
    const shutdown = (signal: string): void => {
      console.log(`\n${signal} recibido, cerrando...`);

      this.httpServer?.close(() => {
        void closeDatabase().finally(() => process.exit(0));
      });

      // Si algo se cuelga (una conexión idle), no esperamos para siempre.
      setTimeout(() => process.exit(0), 5_000).unref();
    };

    process.once("SIGINT", () => shutdown("SIGINT"));
    process.once("SIGTERM", () => shutdown("SIGTERM"));
  }
}
