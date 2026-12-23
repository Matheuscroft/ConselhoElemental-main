import { lugarDaSubarea, seloDoLugar } from '@/lib/arcadia/lugares';
import type { SubareaDoLazer } from '@/lib/arcadia/tipos';

/** O retrato do canto da ilha, pequeno, ao lado de um nome. */
export const Miniatura = ({ subarea }: { subarea: SubareaDoLazer }) => <span className="arc-miniatura" aria-hidden="true"><img src={seloDoLugar(lugarDaSubarea(subarea).id)} alt="" width={240} height={240} loading="lazy" decoding="async" /></span>;
