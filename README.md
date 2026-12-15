\# AutoFlow AI



\*\*AI-Powered Customer Support Workflow Automation Platform\*\*



AutoFlow AI is an intelligent workflow automation platform that uses Google's Gemini AI to analyze customer messages, classify support requests, prioritize issues, and route them through configurable workflows with human approval for high-priority cases.



It also supports document processing, bulk message classification, approval management, and execution tracking through a modern web dashboard.



\## Features



\### 1. AI Customer Message Analyzer

\- Analyze customer messages using Google Gemini AI.

\- Automatically identify message categories.

\- Detect priority levels: High, Medium, and Low.

\- Analyze customer sentiment.

\- Generate AI summaries and recommended actions.

\- Generate suggested customer replies.



\### 2. Intelligent Workflow Routing

\- Automatically route analyzed messages.

\- Apply priority-based workflow conditions.

\- Create approval requests for messages requiring human review.

\- Track workflow execution outcomes.



\### 3. Document Processing

\- Upload PDF, TXT, CSV, and XLSX files.

\- Extract text and structured records.

\- Display extracted content previews.

\- Validate file formats and upload sizes.



\### 4. Bulk AI Classification

\- Upload CSV and XLSX files.

\- Classify multiple customer messages.

\- Display successful and failed classifications.

\- View category, priority, sentiment, and processing status.



\### 5. Human Approval Management

\- View pending approval requests.

\- Approve or reject requests.

\- Track approval status.

\- Synchronize approval updates with execution history.



\### 6. Execution History

\- Track workflow executions.

\- View customer messages and AI classifications.

\- Search execution records.

\- Filter by status and priority.

\- Monitor completed, pending, approved, rejected, and failed executions.



\### 7. Workflow Management

\- Enable or disable individual workflows.

\- Persist workflow settings using SQLite.

\- Enforce workflow availability at the backend level.



\### 8. Analytics and Settings

\- Dashboard analytics and execution statistics.

\- Application information and workflow status.

\- Local SQLite storage for application records.



\## Technology Stack



| Component | Technologies |

|---|---|

| Frontend | React 19, Vite 8 |

| Styling | Tailwind CSS 4 |

| Charts | Recharts |

| Icons | Lucide React |

| Backend | Python, FastAPI |

| AI | Google Gemini API |

| Database | SQLite |

| Data Processing | Pandas, OpenPyXL |

| PDF Processing | pypdf |

| API Communication | REST API |



\## Project Architecture



```text

autoflow-ai/

│

├── backend/

│   ├── app/

│   │   ├── api/

│   │   │   └── routes.py

│   │   │

│   │   ├── database/

│   │   │   ├── approval\_db.py

│   │   │   ├── execution\_db.py

│   │   │   └── workflow\_settings\_db.py

│   │   │

│   │   ├── engine/

│   │   │   ├── conditions.py

│   │   │   └── executor.py

│   │   │

│   │   ├── services/

│   │   │   ├── classifier.py

│   │   │   ├── document\_parser.py

│   │   │   ├── gemini.py

│   │   │   └── workflow\_router.py

│   │   │

│   │   ├── config.py

│   │   └── main.py

│   │

│   ├── .env.example

│   └── requirements.txt

│

├── frontend/

│   ├── public/

│   ├── src/

│   │   ├── assets/

│   │   ├── App.jsx

│   │   ├── App.css

│   │   ├── index.css

│   │   └── main.jsx

│   │

│   └── package.json

│

├── exports/

├── sample\_data/

├── tests/

├── .gitignore

└── README.md

```



\## Getting Started



\### Prerequisites



Install the following:



\- Python 3.12

\- Node.js and npm

\- Git

\- Google Gemini API key



\### 1. Clone the repository



```bash

git clone https://github.com/YOUR\_USERNAME/autoflow-ai.git

cd autoflow-ai

```



\### 2. Set up the backend



```bash

cd backend



python -m venv venv

```



Activate the virtual environment.



\*\*Windows:\*\*



```cmd

venv\\Scripts\\activate

```



Install dependencies:



```bash

pip install -r requirements.txt

```



\### 3. Configure environment variables



Create a `.env` file inside the backend directory.



Copy the contents of `.env.example` and add your own Gemini API key.



```env

GEMINI\_API\_KEY=your\_gemini\_api\_key\_here

GEMINI\_MODEL=gemini-3.5-flash-lite

```



Never upload your actual API key to GitHub.



\### 4. Start the backend



From the backend directory:



```bash

python -m uvicorn app.main:app --reload

```



Backend URL:



http://127.0.0.1:8000



Interactive API documentation:



http://127.0.0.1:8000/docs



\### 5. Start the frontend



Open another terminal:



```bash

cd frontend



npm install

npm run dev

```



Frontend URL:



http://localhost:5173/



\## API Reference



| Method | Endpoint | Description |

|---|---|---|

| GET | `/` | Application root |

| GET | `/health` | Health check |

| POST | `/api/classify` | Classify a customer message |

| POST | `/api/route` | Analyze and route a message |

| POST | `/api/upload` | Process uploaded documents |

| POST | `/api/batch-classify` | Bulk message classification |

| GET | `/api/workflow-settings` | Retrieve workflow settings |

| PUT | `/api/workflow-settings/{workflow\_id}` | Update workflow settings |

| GET | `/api/approvals` | List approval requests |

| POST | `/api/approvals/{approval\_id}/approve` | Approve a request |

| POST | `/api/approvals/{approval\_id}/reject` | Reject a request |

| GET | `/api/executions` | Retrieve execution history |

| GET | `/api/analytics` | Retrieve dashboard analytics |



\## Application Workflow



```text

Customer Message / Document

&#x20;           |

&#x20;           v

&#x20;      Gemini AI

&#x20;           |

&#x20;           v

&#x20;  Message Classification

&#x20;           |

&#x20;           v

&#x20;  Priority \& Sentiment

&#x20;           |

&#x20;           v

&#x20;   Workflow Routing

&#x20;           |

&#x20;      +----+----+

&#x20;      |         |

&#x20;      v         v

&#x20;  Standard   High Priority

&#x20;  Workflow   Approval

&#x20;      |         |

&#x20;      v         v

&#x20;  Execution  Human Review

&#x20;  History        |

&#x20;             +---+---+

&#x20;             |       |

&#x20;             v       v

&#x20;          Approve  Reject

&#x20;             |       |

&#x20;             +---+---+

&#x20;                 |

&#x20;                 v

&#x20;          Execution History

```



\## Testing



The application was manually tested during development.



| Test Area | Result |

|---|---|

| Dashboard and navigation | Passed |

| Workflow enable/disable | Passed |

| Workflow settings persistence | Passed |

| Customer message analysis | Passed |

| Document processing | Passed |

| Bulk classification | Passed |

| Approval request creation | Passed |

| Approve and reject actions | Passed |

| Execution history | Passed |

| Search and filters | Passed |

| Settings page | Passed |

| Application refresh | Passed |



Bulk classification was tested with five customer messages, with all five successfully classified.



\## Database



AutoFlow AI uses SQLite for local application data, including:



\- Approval requests

\- Workflow execution records

\- Workflow configuration settings



Database files are generated locally and are not included in the repository.



\## Security



\- Gemini API keys are stored in backend environment variables.

\- Environment files are excluded from Git.

\- Local databases and virtual environments are excluded from Git.

\- AI analysis and workflow processing are handled by the backend.



\## Future Improvements



\- More configurable workflow conditions.

\- Additional AI providers.

\- Advanced workflow analytics.

\- Email and customer support integrations.

\- Production deployment and authentication.

\- Automated backend and frontend testing.



\## Author



\*\*Aditya Sonawane\*\*



Artificial Intelligence and Machine Learning



GitHub: https://github.com/AdityaSonawane-Code



\---



\*AutoFlow AI — Turning customer support messages into intelligent, manageable workflows.\*



