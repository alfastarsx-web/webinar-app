import {Dialog} from "@gravity-ui/uikit";

// Xavfli amallar uchun tasdiqlash oynasi (ai.myteacher.uz bilan bir xil).
export default function ConfirmDialog({
                                          open,
                                          onClose,
                                          onConfirm,
                                          loading = false,
                                          title = 'Tasdiqlang',
                                          message = "Bu amalni qaytarib bo'lmaydi. Davom etasizmi?",
                                          confirmText = "O'chirish",
                                          cancelText = 'Bekor qilish',
                                      }) {
    return (
        <Dialog open={open} onClose={onClose} size="s">
            <Dialog.Header caption={title}/>
            <Dialog.Body>{message}</Dialog.Body>
            <Dialog.Footer
                onClickButtonCancel={onClose}
                onClickButtonApply={onConfirm}
                textButtonApply={confirmText}
                textButtonCancel={cancelText}
                propsButtonApply={{view: 'outlined-danger', loading}}
            />
        </Dialog>
    )
}
