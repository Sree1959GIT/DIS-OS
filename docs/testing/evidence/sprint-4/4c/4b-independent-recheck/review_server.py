from dataclasses import replace
from uuid import UUID
from fastapi import HTTPException
import tests.browser_server as fixture
from dis_os.quant_store import InMemoryQuantitative
from dis_os.council_store import InMemoryCouncil
from dis_os.decision_store import InMemoryDecisions
from dis_os.review_store import InMemoryReviews
from dis_os.contracts import Role
original=fixture.create_app
reviews=None
saved={}
def capture(s):
 global reviews
 q=InMemoryQuantitative(s.cases,s.audit);c=InMemoryCouncil(s.cases,q,s.audit);d=InMemoryDecisions(c,s.audit)
 reviews=InMemoryReviews(d,s.audit)
 return original(replace(s,quantitative=q,council=c,decisions=d,reviews=reviews))
fixture.create_app=capture
app=fixture.make_app()
@app.post('/api/__review__/restriction/{record_id}')
def restrict(record_id:UUID, restore:bool=False):
 with reviews.transaction():
  r=reviews._records.get(record_id)
  if r is None:raise HTTPException(404)
  if restore:
   reviews._records[record_id]=saved[record_id]
  else:
   saved.setdefault(record_id,r)
   reviews._records[record_id]=r.model_copy(update={'allowed_roles':tuple(x for x in r.allowed_roles if x!=Role.VIEWER)})
 return {'restricted':not restore}

