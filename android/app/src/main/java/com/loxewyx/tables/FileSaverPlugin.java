package com.loxewyx.tables;

import android.app.Activity;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.util.Base64;
import android.provider.OpenableColumns;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.OutputStream;

@CapacitorPlugin(name = "FileSaver")
public class FileSaverPlugin extends Plugin {

    @PluginMethod
    public void saveFile(PluginCall call) {
        String fileName = call.getString("fileName");
        String contentBase64 = call.getString("contentBase64");
        String mimeType = call.getString(
                "mimeType",
                "application/octet-stream"
        );

        if (fileName == null || fileName.trim().isEmpty()) {
            call.reject("Falta el nombre del archivo");
            return;
        }

        if (contentBase64 == null) {
            call.reject("Falta el contenido del archivo");
            return;
        }

        fileName = sanitizeFileName(fileName);

        if (!fileName.toLowerCase().endsWith(".msgpack")) {
            fileName += ".msgpack";
        }

        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);

        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(mimeType);

        intent.putExtra(Intent.EXTRA_TITLE, fileName);

        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        intent.addFlags(Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);

        startActivityForResult(
                call,
                intent,
                "saveFileResult"
        );
    }

    @ActivityCallback
    public void saveFileResult(
            PluginCall call,
            ActivityResult result
    ) {
        if (result.getResultCode() != Activity.RESULT_OK) {
            call.reject("Cancelado");
            return;
        }

        Intent data = result.getData();

        if (data == null) {
            call.reject("No se seleccionó ningún archivo");
            return;
        }

        Uri uri = data.getData();

        if (uri == null) {
            call.reject("No se seleccionó ningún archivo");
            return;
        }

        String contentBase64 = call.getString("contentBase64");

        if (contentBase64 == null) {
            call.reject("Falta el contenido del archivo");
            return;
        }

        try {
            int takeFlags =
                    data.getFlags()
                            & (
                                Intent.FLAG_GRANT_READ_URI_PERMISSION
                                | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                            );

            if (takeFlags != 0) {
                try {
                    getContext()
                            .getContentResolver()
                            .takePersistableUriPermission(
                                    uri,
                                    takeFlags
                            );
                } catch (Exception ignored) {
                    // No todos los proveedores permiten permisos persistentes.
                }
            }

            byte[] content;

            try {
                content = Base64.decode(
                        contentBase64,
                        Base64.DEFAULT
                );
            } catch (IllegalArgumentException error) {
                call.reject(
                        "El contenido Base64 no es válido",
                        error
                );
                return;
            }

            try (OutputStream outputStream =
                         getContext()
                                 .getContentResolver()
                                 .openOutputStream(uri, "wt")) {

                if (outputStream == null) {
                    call.reject(
                            "No se pudo abrir el archivo seleccionado"
                    );
                    return;
                }

                outputStream.write(content);
                outputStream.flush();
            }

            String savedFileName = getFileName(uri);

            if (savedFileName == null || savedFileName.trim().isEmpty()) {
                savedFileName = "Mesas.msgpack";
            }

            JSObject response = new JSObject();
            response.put("fileName", savedFileName);

            call.resolve(response);

        } catch (Exception error) {
            call.reject(
                    "Error guardando el archivo",
                    error
            );
        }
    }

    private String getFileName(Uri uri) {
        Cursor cursor = null;

        try {
            cursor = getContext()
                    .getContentResolver()
                    .query(
                            uri,
                            new String[]{OpenableColumns.DISPLAY_NAME},
                            null,
                            null,
                            null
                    );

            if (cursor != null && cursor.moveToFirst()) {
                int nameIndex =
                        cursor.getColumnIndex(
                                OpenableColumns.DISPLAY_NAME
                        );

                if (nameIndex >= 0) {
                    return cursor.getString(nameIndex);
                }
            }
        } catch (Exception ignored) {
            // Algunos proveedores no exponen DISPLAY_NAME.
        } finally {
            if (cursor != null) {
                cursor.close();
            }
        }

        return null;
    }

    private String sanitizeFileName(String fileName) {
        String name = fileName.trim();

        name = name.replaceAll(
                "[\\\\/:*?\"<>|]",
                "_"
        );

        if (name.isEmpty()) {
            return "Mesas";
        }

        return name;
    }
}
