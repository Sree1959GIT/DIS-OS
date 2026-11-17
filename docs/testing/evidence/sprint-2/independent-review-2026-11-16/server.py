from datetime import datetime, timezone
from uuid import UUID
import uvicorn
from dis_os.adapters import DemoIdentity
from dis_os.api import Services, create_app
from dis_os.contracts import Principal, Role
from dis_os.seed import seed_adapters
identity, registry, audit = seed_adapters(datetime.now(timezone.utc))
sessions = {f'demo-{r.value}': identity.authenticate(f'demo-{r.value}') for r in Role}
for i, r in enumerate(Role):
    for prefix, tenant, workspace in [('foreign',2,20), ('elsewhere',1,99)]:
        sessions[f'{prefix}-{r.value}'] = Principal(subject_id=UUID(int=900+i),tenant_id=UUID(int=tenant),workspace_id=UUID(int=workspace),role=r)
app = create_app(Services(DemoIdentity(sessions), registry, audit))
uvicorn.run(app, host='127.0.0.1', port=18000)
