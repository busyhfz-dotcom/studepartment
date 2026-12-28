import type { Prisma } from '@studepartment/db';
/** An explicit dual-degree title, an NIH F30 notice or a listed dual-degree programme, never generic PhD keywords. */
export function mdPhdAudienceWhere(): Prisma.OpportunityWhereInput {
  return {
    NOT: ['mdphd-wellcome-health-professionals:', 'mdphd-bif-md-fellowships:'].map(startsWith =>
      ({ sourceName: 'Official programme pages', sourceRecordId: { startsWith } })),
    type:{in:['PHD','PHD_SCHOLARSHIP','FELLOWSHIP']}, OR:[
    ...['MD-PhD','MD/PhD','MD–PhD','MD - PhD','M.D./Ph.D.','M.D.-Ph.D.','MB-PhD','MB/PhD','MBPhD'].map(text=>({title:{contains:text,mode:'insensitive' as const}})),
    // Two legacy IDs refer to single-degree fellowships. Keep their stable keys.
    {sourceName:'Official programme pages',sourceRecordId:{startsWith:'mdphd-'}},
    {sourceName:'Grants.gov',organization:{name:{contains:'National Institutes of Health',mode:'insensitive'}},OR:[
      {title:{contains:'(F30',mode:'insensitive'}},{title:{contains:' F30)',mode:'insensitive'}},
    ]},
  ]};
}
