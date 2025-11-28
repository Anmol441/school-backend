const Complain = require('../models/complainSchema.js');

const complainCreate = async (req, res) => {
    try {
        const complain = new Complain(req.body)
        const result = await complain.save()
        res.send(result)
    } catch (err) {
        res.status(500).json(err);
    }
};

const complainList = async (req, res) => {
    try {
        const complains = await Complain.find({ school: req.params.id })
            .populate("user", "name")     // populate name for student/teacher
            .select("user complaint date school");

        return res.json(complains);       // always return array
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const deleteComplain = async (req, res) => {
    try {
        const result = await Complain.findByIdAndDelete(req.params.id);
        if (!result) {
            return res.status(404).json({ message: "Complain not found" });
        }
        res.json({ message: "Complain deleted successfully" });
    } catch (err) {
        res.status(500).json(err);
    }
};

module.exports = { complainCreate, complainList ,deleteComplain };
