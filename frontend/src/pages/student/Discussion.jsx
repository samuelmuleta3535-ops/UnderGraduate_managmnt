import api, { useFetch } from '../../api.js';
import { Alert, Loading } from '../../components/ui.jsx';
import { Composer, Thread } from '../../components/Thread.jsx';

export default function Discussion() {
  const { data, loading, error, reload } = useFetch('/student/discussion');
  if (loading && !data) return <Loading />;
  if (error) return <Alert type="error">{error}</Alert>;
  if (!data.project) return <div><h2>Discussion</h2><Alert type="info">No project assigned yet.</Alert></div>;

  return (
    <div>
      <h2>Discussion</h2>
      <p className="muted">Progress, feedback, guidelines, references and files with your advisor{data.project.advisor_name ? `: ${data.project.advisor_name}` : ''}.</p>
      {data.closed ? (
        <Alert type="info">The discussion is closed because your project is completed and the result was released.</Alert>
      ) : (
        <div className="card">
          <Thread progress={data.progress} empty="No messages yet. Start by sending your progress." />
          <Composer showPercent button="Send" placeholder="Write your progress or a question for your advisor…"
            onSend={async (fd) => { await api.post('/student/progress', fd); reload(); }} />
        </div>
      )}
    </div>
  );
}
