import { ReactNode } from 'react';

// Components
import { Button } from '../Button/Button';
import { Modal } from '../Modal/Modal';

type Props = {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Asks the player to confirm an action that cannot be undone. */
export const ConfirmDialog = ({ title, children, confirmLabel, cancelLabel = 'Cancel', onConfirm, onCancel }: Props) => (
  <Modal onClose={onCancel}>
    <div role="dialog" aria-label={title}>
      <div className="text-3xl lg:text-4xl text-primary pb-4">{title}</div>
      <div className="text-gray-700 pb-8">{children}</div>
      <div className="flex flex-wrap justify-center gap-4">
        <Button onClick={onCancel} className="text-lg lg:text-xl">{cancelLabel}</Button>
        <Button onClick={onConfirm} className="bg-secondary text-lg lg:text-xl">{confirmLabel}</Button>
      </div>
    </div>
  </Modal>
);
