import { db } from "./db";
import fs from "fs";

function render(view: string) {
    const layout = fs.readFileSync("./views/layout/main.html", "utf8");
    return layout.replace("{{content}}", view);
}

Bun.serve({
    port: 3000,
    async fetch(req) {
        const url = new URL(req.url);

        if (url.pathname == "/") {
            const [mCount]: any = await db.query("SELECT COUNT(*) as total FROM mahasiswa");
            const [jCount]: any = await db.query("SELECT COUNT(*) as total FROM jurusan");
            let view = fs.readFileSync("./views/dashboard/index.html", "utf8");
            view = view.replace("{{total_mahasiswa}}", mCount[0].total).replace("{{total_jurusan}}", jCount[0].total);
            return new Response(render(view), { headers: { "Content-Type": "text/html" } });
        }

        if (url.pathname == "/mahasiswa") {
            const [rows]: any = await db.query(`
                SELECT mahasiswa.id, mahasiswa.nama, jurusan.nama_jurusan, mahasiswa.angkatan 
                FROM mahasiswa LEFT JOIN jurusan ON mahasiswa.jurusan_id = jurusan.id
            `);
            let table = "";
            rows.forEach((m: any) => {
                table += `<tr>
                    <td class="p-2">${m.id}</td>
                    <td class="p-2">${m.nama}</td>
                    <td class="p-2">${m.nama_jurusan || '-'}</td>
                    <td class="p-2">${m.angkatan}</td>
                    <td class="p-2">
                        <a class="text-blue-500" href="/mahasiswa/edit/${m.id}">Edit</a>
                        <a class="text-red-500 ml-2" href="/mahasiswa/delete/${m.id}">Delete</a>
                    </td>
                </tr>`;
            });
            let view = fs.readFileSync("./views/mahasiswa/index.html", "utf8");
            view = view.replace("{{rows}}", table);
            return new Response(render(view), { headers: { "Content-Type": "text/html" } });
        }

        if (url.pathname == "/mahasiswa/create") {
            const [jurusan]: any = await db.query("SELECT * FROM jurusan");
            let options = "";
            jurusan.forEach((j: any) => { options += `<option value="${j.id}">${j.nama_jurusan}</option>`; });
            let view = fs.readFileSync("./views/mahasiswa/form.html", "utf8");
            view = view.replace("{{action}}", "/mahasiswa/store").replace("{{nama}}", "").replace("{{options}}", options).replace("{{angkatan}}", "");
            return new Response(render(view), { headers: { "Content-Type": "text/html" } });
        }

        if (url.pathname == "/mahasiswa/store" && req.method == "POST") {
            const body = await req.formData();
            await db.query("INSERT INTO mahasiswa (nama, jurusan_id, angkatan) VALUES (?,?,?)", [body.get("nama"), body.get("jurusan_id"), body.get("angkatan")]);
            return Response.redirect("/mahasiswa", 302);
        }

        if (url.pathname.startsWith("/mahasiswa/edit/")) {
            const id = url.pathname.split("/")[3];
            const [mhs]: any = await db.query("SELECT * FROM mahasiswa WHERE id=?", [id]);
            const [jurusan]: any = await db.query("SELECT * FROM jurusan");
            let options = "";
            jurusan.forEach((j: any) => {
                let sel = j.id == mhs[0].jurusan_id ? "selected" : "";
                options += `<option value="${j.id}" ${sel}>${j.nama_jurusan}</option>`;
            });
            let view = fs.readFileSync("./views/mahasiswa/form.html", "utf8");
            view = view.replace("{{action}}", `/mahasiswa/update/${id}`).replace("{{nama}}", mhs[0].nama).replace("{{options}}", options).replace("{{angkatan}}", mhs[0].angkatan);
            return new Response(render(view), { headers: { "Content-Type": "text/html" } });
        }

        if (url.pathname.startsWith("/mahasiswa/update/") && req.method == "POST") {
            const id = url.pathname.split("/")[3];
            const body = await req.formData();
            await db.query("UPDATE mahasiswa SET nama=?, jurusan_id=?, angkatan=? WHERE id=?", [body.get("nama"), body.get("jurusan_id"), body.get("angkatan"), id]);
            return Response.redirect("/mahasiswa", 302);
        }

        if (url.pathname.startsWith("/mahasiswa/delete/")) {
            const id = url.pathname.split("/")[3];
            await db.query("DELETE FROM mahasiswa WHERE id=?", [id]);
            return Response.redirect("/mahasiswa", 302);
        }

        if (url.pathname == "/jurusan") {
            const [rows]: any = await db.query("SELECT * FROM jurusan");
            let table = "";
            rows.forEach((j: any) => {
                table += `<tr>
                    <td class="p-2">${j.id}</td>
                    <td class="p-2">${j.nama_jurusan}</td>
                    <td class="p-2">
                        <a class="text-blue-500" href="/jurusan/edit/${j.id}">Edit</a>
                        <a class="text-red-500 ml-2" href="/jurusan/delete/${j.id}">Delete</a>
                    </td>
                </tr>`;
            });
            let view = fs.readFileSync("./views/jurusan/index.html", "utf8");
            view = view.replace("{{rows}}", table);
            return new Response(render(view), { headers: { "Content-Type": "text/html" } });
        }

        if (url.pathname == "/jurusan/create") {
            let view = fs.readFileSync("./views/jurusan/form.html", "utf8");
            view = view.replace("{{action}}", "/jurusan/store").replace("{{nama_jurusan}}", "");
            return new Response(render(view), { headers: { "Content-Type": "text/html" } });
        }

        if (url.pathname == "/jurusan/store" && req.method == "POST") {
            const body = await req.formData();
            await db.query("INSERT INTO jurusan (nama_jurusan) VALUES (?)", [body.get("nama_jurusan")]);
            return Response.redirect("/jurusan", 302);
        }

        if (url.pathname.startsWith("/jurusan/edit/")) {
            const id = url.pathname.split("/")[3];
            const [jur]: any = await db.query("SELECT * FROM jurusan WHERE id=?", [id]);
            let view = fs.readFileSync("./views/jurusan/form.html", "utf8");
            view = view.replace("{{action}}", `/jurusan/update/${id}`).replace("{{nama_jurusan}}", jur[0].nama_jurusan);
            return new Response(render(view), { headers: { "Content-Type": "text/html" } });
        }

        if (url.pathname.startsWith("/jurusan/update/") && req.method == "POST") {
            const id = url.pathname.split("/")[3];
            const body = await req.formData();
            await db.query("UPDATE jurusan SET nama_jurusan=? WHERE id=?", [body.get("nama_jurusan"), id]);
            return Response.redirect("/jurusan", 302);
        }

        if (url.pathname.startsWith("/jurusan/delete/")) {
            const id = url.pathname.split("/")[3];
            await db.query("DELETE FROM jurusan WHERE id=?", [id]);
            return Response.redirect("/jurusan", 302);
        }

        return new Response("Not Found", { status: 404 });
    }
});