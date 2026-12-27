// Alles in watt. De laadpaal kan met load balancing pauzeren, de rest niet.
function pastHet(capaciteit, som, laadpaal) {
  if (som <= capaciteit) return 'past';
  if (laadpaal && som - laadpaal < capaciteit) return 'slim';
  return 'krap';
}
if (typeof module !== 'undefined') module.exports = pastHet;
