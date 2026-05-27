import styles from './ConfirmModal.module.css';

function ConfirmModal({ title, message, confirmLabel, cancelLabel, onConfirm, onCancel }) {
  return (
    <div className={styles.overlay} onClick={onCancel}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.message}>{message}</p>
        <div className={styles.buttons}>
          <button className={styles.confirmButton} onClick={onConfirm}>
            {confirmLabel || 'Yes'}
          </button>
          <button className={styles.cancelButton} onClick={onCancel}>
            {cancelLabel || 'Cancel'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmModal;
