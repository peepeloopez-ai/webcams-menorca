// Conector MCP sin estado y sin datos privados: una herramienta que muestra una webcam pública.
const VISTA = require("./vista.js");
const URI = "ui://webcams/directo";
const CAMARAS = { "cala-tirant":"Cala Tirant", "sa-mesquida":"Sa Mesquida", "punta-prima":"Punta Prima", "santo-tomas":"Santo Tomás" };
const META = { ui:{ prefersBorder:false, csp:{ connectDomains:["https://str4.strei.es"], resourceDomains:["https://cdn.jsdelivr.net", "https://str4.strei.es"] } } };
const TOOL = {
  name:"ver_webcam", title:"Ver webcam en directo",
  description:"Muestra en directo una webcam de playa de Menorca: Cala Tirant, Sa Mesquida, Punta Prima o Santo Tomás.",
  inputSchema:{ type:"object", properties:{ camara:{ type:"string", enum:Object.keys(CAMARAS), description:"Cámara que se muestra" } }, additionalProperties:false },
  annotations:{ readOnlyHint:true, destructiveHint:false, idempotentHint:true, openWorldHint:false },
  _meta:{ ui:{ resourceUri:URI }, "ui/resourceUri":URI },
};
const VERSIONES = ["2025-11-25", "2025-06-18", "2025-03-26"];
function responde({ method, params = {} }){
  switch (method){
    case "initialize": return { protocolVersion:VERSIONES.includes(params.protocolVersion) ? params.protocolVersion : VERSIONES[0], capabilities:{ tools:{}, resources:{} }, serverInfo:{ name:"Webcams Menorca", version:"1.0.0" } };
    case "ping": return {};
    case "tools/list": return { tools:[TOOL] };
    case "tools/call": {
      if (params.name !== TOOL.name) throw [-32602, "Herramienta desconocida"];
      const camara = params.arguments?.camara ?? "cala-tirant";
      if (!Object.hasOwn(CAMARAS, camara)) return { isError:true, content:[{ type:"text", text:"No conozco esa cámara." }] };
      return { content:[{ type:"text", text:`Webcam de ${CAMARAS[camara]} en directo.` }], structuredContent:{ camara } };
    }
    case "resources/list": return { resources:[{ uri:URI, name:"Webcam en directo", mimeType:"text/html;profile=mcp-app", _meta:META }] };
    case "resources/templates/list": return { resourceTemplates:[] };
    case "resources/read":
      if (params.uri !== URI) throw [-32002, "Recurso desconocido"];
      return { contents:[{ uri:URI, mimeType:"text/html;profile=mcp-app", text:VISTA, _meta:META }] };
    default: throw [-32601, "Método no disponible"];
  }
}
module.exports = (req, res) => {
  if (req.method !== "POST"){ res.setHeader("Allow", "POST"); return res.status(405).json({ jsonrpc:"2.0", id:null, error:{ code:-32000, message:"Method not allowed" } }); }
  const m = req.body;
  if (!m || typeof m !== "object" || Array.isArray(m) || typeof m.method !== "string") return res.status(400).json({ jsonrpc:"2.0", id:null, error:{ code:-32600, message:"Petición no válida" } });
  if (m.id === undefined) return res.status(202).end();
  try { res.status(200).json({ jsonrpc:"2.0", id:m.id, result:responde(m) }); }
  catch (e){ const [code, message] = Array.isArray(e) ? e : [-32603, "Error interno"]; res.status(200).json({ jsonrpc:"2.0", id:m.id, error:{ code, message } }); }
};
