import { notFound } from 'next/navigation'
import Proof from '../dashboard/Proof'

async function ignore(){ 'use server' }
export const metadata = { title: 'Proof invoice preview', robots: { index:false, follow:false } }
export default function InvoicePreview(){
  if(process.env.VERCEL_ENV !== 'preview') notFound()
  return <main style={{maxWidth:1100, margin:'5vh auto', padding:'0 4%',color:'#eee'}}>
    <p style={{fontSize:14, marginBottom:20}}>Sample data only. Select Review amounts, open an inquiry and try linking INV-1042.</p>
    <Proof rows={[]} account="example" period="Preview" loading={false} error={false} limited={false} onSave={ignore}/>
  </main>
}
