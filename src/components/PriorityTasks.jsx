export default function PriorityTasks({ tasks, onToggleTask, onSeeAll }) {
  const completed = tasks.filter((task) => task.completed).length;
  const progress = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;

  return (
    <section className="panel">
      <div className="panel-head">
        <div><div className="panel-title">Priority tasks</div><div className="panel-sub">A few things to keep moving</div></div>
        <button className="text-btn" onClick={onSeeAll}>See all&nbsp; ›</button>
      </div>
      <div className="task-list">
        {tasks.slice(0, 4).map((task) => (
          <div className="task" key={task.id}>
            <button
              className={`check ${task.completed ? "done" : ""}`}
              onClick={() => onToggleTask(task.id)}
              aria-label={task.completed ? "Mark task incomplete" : "Complete task"}
              aria-pressed={task.completed}
            >{task.completed ? "✓" : ""}</button>
            <div className="task-body">
              <div className={`task-name ${task.completed ? "completed" : ""}`}>{task.title}</div>
              <div className="task-event">{task.event}</div>
            </div>
            <div className="task-due">{task.due}</div>
          </div>
        ))}
      </div>
      <div className="progress-area">
        <div className="progress-label"><span>Weekly checklist</span><b>{progress}% complete</b></div>
        <div className="progress-track"><div className="progress-bar" style={{ width: `${progress}%` }} /></div>
      </div>
    </section>
  );
}
