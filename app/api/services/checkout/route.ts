import {serviceOrigin,privateServiceOrder,refreshServicePayment,mpRequest,serviceError} from '@/app/lib/services-server';
export async function POST(req:Request){try{serviceOrigin(req);const b=await req.json();let {db,order:o}=await privateServiceOrder(b.orderNumber,b.token);
 if(o.mp_order_id){await refreshServicePayment(o);o=(await privateServiceOrder(b.orderNumber,b.token)).order;}
 if(o.payment_status!=='pending')throw Error('Esta solicitud ya tiene un pago o requiere revisión. Consulta el estado antes de continuar.');
 if(o.checkout_url)return Response.json({checkoutUrl:o.checkout_url},{headers:{'Cache-Control':'no-store'}});
 const base=process.env.NEXT_PUBLIC_SITE_URL||'https://ibraco-web.vercel.app';const back=new URL('/servicios/pago?pedido='+encodeURIComponent(o.order_number),base).href;
 const payload={type:'online',processing_mode:'manual',total_amount:String(o.amount),external_reference:o.order_number,description:o.service_name,payer:{email:o.email},items:[{title:o.service_name,quantity:1,unit_price:String(o.amount)}],config:{online:{success_url:back,failure_url:back,pending_url:back,auto_return:'all'}}};
 // Guardar una sola carga por solicitud: la misma llave y el mismo cuerpo sobreviven a reintentos.
 const saved=await db.from('service_orders').update({checkout_request:payload}).eq('id',o.id).is('checkout_request',null);if(saved.error)throw Error('No fue posible preparar el pago');
 o=(await privateServiceOrder(b.orderNumber,b.token)).order;
 const mp=await mpRequest('',o.checkout_request,o.id);
 if(!mp.id||!mp.checkout_url||!/^https:\/\/([a-z0-9-]+\.)*mercadopago\.(com|com\.co|com\.ar|com\.br|com\.mx|cl|com\.pe|com\.uy)\//i.test(mp.checkout_url))throw Error('El proveedor no devolvió un enlace de pago válido');
 const r=await db.from('service_orders').update({mp_order_id:String(mp.id),checkout_url:mp.checkout_url}).eq('id',o.id);if(r.error)throw Error('No fue posible guardar la referencia. Reintenta desde esta misma solicitud.');return Response.json({checkoutUrl:mp.checkout_url},{headers:{'Cache-Control':'no-store'}});
 }catch(e){return serviceError(e);}}
