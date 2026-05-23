# 배포 가이드 (Vercel + Cloudtype)

쇼핑몰 데모는 **프론트(Vercel)** 와 **API(Cloudtype)** 를 분리해 배포합니다.  
CLI 없이 **각 플랫폼 웹 대시보드**에서만 진행하는 기준입니다.

| 구분 | 플랫폼 | 폴더 | 실행 |
|------|--------|------|------|
| 프론트 | [Vercel](https://vercel.com) | `client/` | `npm run build` → `dist/` |
| API | [Cloudtype](https://cloudtype.io) | `server/` | `npm start` → `node src/index.js` |
| DB | MongoDB Atlas | — | 클라우드 |

---

## 배포 순서 (요약)

```
① 사전 준비 (Git, Atlas)
    ↓
② Cloudtype — server 배포 → API URL 확보
    ↓
③ /health 로 DB 연결 확인
    ↓
④ Vercel — client 배포 (VITE_API_BASE = Cloudtype URL)
    ↓
⑤ Cloudtype — CLIENT_ORIGIN = Vercel URL → 재배포
    ↓
⑥ 기능 테스트
```

> **이유:** Vercel은 API 주소가 필요하고, 서버 CORS는 Vercel URL이 나온 뒤에야 `CLIENT_ORIGIN`을 정확히 넣을 수 있습니다.

---

## 사전 준비 체크리스트

### Git

- [ ] GitHub에 저장소 push
- [ ] `server/.env`, `client/.env.development`는 **올리지 않음** (`.gitignore` 처리됨)
- [ ] `client/dist/`, `node_modules/` 제외

### MongoDB Atlas

- [ ] 클러스터·DB 사용자·비밀번호
- [ ] **Network Access** → `0.0.0.0/0` (Cloudtype은 고정 IP가 없음) 또는 허용 IP 추가
- [ ] 연결 문자열 → Cloudtype 환경 변수 `MONGODB_ATLAS_URI`

### 계정

- [ ] [Cloudtype](https://cloudtype.io) 로그인
- [ ] [Vercel](https://vercel.com) 로그인

### 비밀 값 메모 (대시보드에 직접 입력)

로컬 `server/.env`, `client/.env.development`를 참고해 표를 채워 두세요.

---

## 1. Cloudtype (백엔드 · `server` 폴더)

### 모노레포 주의

저장소 루트에 `client/`와 `server/`가 **함께** 있습니다.  
Cloudtype에서는 반드시 **`server`만 루트로** 지정하세요. 루트(`.`)로 두면 `package.json`을 찾지 못해 실패합니다.

### 대시보드 설정 (웹 UI)

1. Cloudtype → **새 프로젝트** → **GitHub** 저장소 연결
2. 서비스 추가 시 유형: **Node.js** (또는 Node 백엔드 템플릿)
3. 아래와 같이 맞춥니다 (화면 이름은 버전에 따라 다를 수 있음):

| 항목 | 값 |
|------|-----|
| **프로젝트 / 루트 경로** | `server` |
| **빌드 명령** | `npm ci` 또는 `npm install` |
| **시작 명령** | `npm start` |
| **포트** | Cloudtype이 부여하는 `PORT` 사용 (별도 입력 없이 자동) |

### 이 프로젝트가 쓰는 명령

`server/package.json`:

```json
"scripts": {
  "start": "node src/index.js"
}
```

`server/src/index.js`는 **`process.env.PORT`** 를 사용합니다. Cloudtype이 `PORT`를 넣어 주므로 추가 설정 없이 동작합니다.

```js
const port = Number(process.env.PORT) || 5000;
```

로컬에서만 `PORT=5000`을 `.env`에 둡니다. Cloudtype에서는 **PORT 환경 변수를 직접 넣지 않아도 됩니다.**

### Cloudtype 환경 변수

**설정 → 환경 변수** (또는 Variables)에 추가:

| Key | 필수 | 설명 | 예시 |
|-----|------|------|------|
| `MONGODB_ATLAS_URI` | ✅ | Atlas 연결 문자열 | `mongodb+srv://...` |
| `JWT_SECRET` | ✅ | JWT 서명용 긴 랜덤 문자열 | |
| `JWT_EXPIRES_IN` | | 토큰 만료 | `7d` |
| `CLIENT_ORIGIN` | ✅ (2차) | Vercel URL (CORS) | `https://xxx.vercel.app` |
| `PORTONE_IMP_CODE` | 결제 시 | PortOne | |
| `PORTONE_INICIS_MID` | 결제 시 | | |
| `PORTONE_INICIS_API_KEY` | 결제 시 | 서버 전용 | |
| `PORTONE_INICIS_API_IV` | 결제 시 | 서버 전용 | |

**1차 배포:** `CLIENT_ORIGIN` 없이 배포해도 서버는 뜹니다 (CORS는 모든 출처 허용).  
**Vercel 배포 후:** `CLIENT_ORIGIN`에 Vercel URL을 넣고 **재배포**하세요.

여러 프론트 URL(프리뷰 + 프로덕션)은 **쉼표**로 구분:

```env
CLIENT_ORIGIN=https://shoping-mall.vercel.app,https://shoping-mall-git-main-xxx.vercel.app
```

### 배포 확인

1. Cloudtype에서 부여한 URL 확인 (예: `https://xxxx.cloudtype.app`)
2. 브라우저 또는 새 탭에서:

   ```
   https://<cloudtype-url>/health
   ```

3. 기대 응답:

   ```json
   { "ok": true, "db": "connected" }
   ```

4. `db: "disconnected"` → Atlas IP 허용·`MONGODB_ATLAS_URI` 확인

---

## 2. Vercel (프론트 · `client` 폴더)

### 대시보드 설정

1. [Vercel](https://vercel.com) → **Add New Project** → 같은 GitHub repo
2. 설정:

| 항목 | 값 |
|------|-----|
| **Root Directory** | `client` |
| **Framework Preset** | Vite |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |

> `client/vercel.json`에 SPA 라우팅(`rewrites`)이 이미 있습니다. `/admin`, `/orders` 등 직접 URL 접속 시 404를 막습니다.

### Vercel 환경 변수 (Production)

**Settings → Environment Variables**:

| Key | 필수 | 값 |
|-----|------|-----|
| `VITE_API_BASE` | ✅ | Cloudtype API URL (**끝에 `/api` 없음**) |
| `VITE_CLOUDINARY_CLOUD_NAME` | 상품 이미지 | |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | | unsigned preset |
| `VITE_PORTONE_STORE_ID` | 결제 | |
| `VITE_PORTONE_CHANNEL_KEY` | 결제 | |
| `VITE_PORTONE_INICIS_MID` | 결제 | 예: `INIpayTest` |

**`VITE_API_BASE` 예시:**

```env
# ✅ 올바름
VITE_API_BASE=https://your-service.cloudtype.app

# ❌ 잘못됨 (로컬 proxy용)
VITE_API_BASE=/api
VITE_API_BASE=https://your-service.cloudtype.app/api
```

환경 변수 변경 후에는 **Redeploy**해야 빌드에 반영됩니다.

### Vercel 배포 확인

- [ ] 배포 URL 접속 (예: `https://xxx.vercel.app`)
- [ ] 홈·상품 목록 로드
- [ ] 로그인 / 회원가입
- [ ] (선택) 결제·관리자 `/admin`

---

## 3. Vercel ↔ Cloudtype 연동 (CORS · API)

### 데이터 흐름

```
브라우저 (Vercel)
    → fetch(VITE_API_BASE + '/products')
    → Cloudtype (Express)
    → MongoDB Atlas
```

### ① Vercel → API (`VITE_API_BASE`)

- 클라이언트: `client/src/config/env.ts`의 `apiBase`
- 프로덕션 빌드 시 `import.meta.env.VITE_API_BASE` 사용
- **Cloudtype 서비스 URL 전체**를 넣습니다 (경로 `/api` 접두사 없음)

### ② API → Vercel (`CLIENT_ORIGIN`)

- 서버: `server/src/app.js` — `CLIENT_ORIGIN`이 있으면 해당 출처만 CORS 허용
- Vercel URL 확정 후 Cloudtype에 설정하고 **서버 재배포**

| 변수 | 설정 위치 | 값 |
|------|-----------|-----|
| `VITE_API_BASE` | Vercel | `https://<cloudtype-host>` |
| `CLIENT_ORIGIN` | Cloudtype | `https://<vercel-host>` |

### ③ 연동 체크리스트

- [ ] `VITE_API_BASE` = Cloudtype URL (`/api` 없음)
- [ ] `CLIENT_ORIGIN` = Vercel URL (`https` 포함, 끝 `/` 없음)
- [ ] Cloudtype `/health` → `db: connected`
- [ ] 브라우저 개발자 도구 Network에서 API 요청 URL·CORS 오류 없음

### 자주 나는 오류

| 증상 | 원인 | 해결 |
|------|------|------|
| CORS blocked | `CLIENT_ORIGIN` 미설정·오타 | Vercel URL 정확히 입력 후 재배포 |
| 404 on API | `VITE_API_BASE`에 `/api` 붙임 | Cloudtype 루트 URL만 사용 |
| Network Error | Atlas IP / DB URI | Network Access, `MONGODB_ATLAS_URI` |
| 빈 화면·옛 API | Vercel 캐시 | Env 변경 후 Redeploy |

---

## 4. Git에 올릴 파일

### 포함

- [ ] `client/` — `src`, `public`, `package.json`, `vercel.json`, `.env.example`
- [ ] `server/` — `src`, `package.json`, `.env.example`
- [ ] 루트 `.gitignore`, `DEPLOY.md`

### 제외

- [ ] `node_modules/`, `client/dist/`, `.env` 파일

---

## 5. 플랫폼별로 올리지 않는 것

| 플랫폼 | 불필요 |
|--------|--------|
| **Vercel** | `server/`, `node_modules/`, 빌드 전 `src/`(산출물은 `dist`만) |
| **Cloudtype** | `client/`, `node_modules/`, `.env` |
| **공통** | `client/dist/` (각자 빌드) |

---

## 6. 로컬 vs 프로덕션

| | 로컬 | 프로덕션 |
|--|------|----------|
| API (클라이언트) | `VITE_API_BASE=/api` → Vite proxy → `:5000` | `VITE_API_BASE=https://xxx.cloudtype.app` |
| CORS (서버) | `CLIENT_ORIGIN` 없음 → 전체 허용 | `CLIENT_ORIGIN` = Vercel URL |
| DB | `MONGODB_ATLAS_URI` 또는 로컬 | `MONGODB_ATLAS_URI` |
| PORT | `.env`의 `5000` | Cloudtype `PORT` (자동) |

---

## 참고

- **Render:** 이 프로젝트는 Vercel + Cloudtype 기준입니다. 예전 Render용 `render.yaml`은 제거했습니다.
- **PortOne / Cloudinary:** 프로덕션 도메인(Vercel URL)을 각 관리자 콘솔에 등록해야 할 수 있습니다.
